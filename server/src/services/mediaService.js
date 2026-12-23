import { HttpError } from '../errors.js'
import { ALLOWED_TYPES } from '../mediaTypes.js'
import { canEditAlbum, canViewAlbum } from '../permissions.js'
import * as albumsRepo from '../repositories/albumsRepository.js'
import * as mediaRepo from '../repositories/mediaRepository.js'
import { deleteFile } from '../storage.js'
import { getVisibleAlbum } from './albumsService.js'

// Rules for media items. See albumsService.js for what a service is.
//
// Media has no permissions of its own: it INHERITS them from its album.
// Whoever may see the album may see its media; whoever may edit the album
// may delete its media. So every check below loads the album and asks
// the same functions from permissions.js.

// PostgreSQL error code for "foreign key violation" (the referenced row,
// here the album, doesn't exist). Full list: postgresql.org/docs/current/errcodes-appendix.html
const FOREIGN_KEY_VIOLATION = '23503'

// ---- Finding media + checking permissions ----

// The media item, if `user` may see its album. Otherwise 404 with the
// SAME message whether the media doesn't exist or its album is private,
// so nobody can probe ids to find out what exists (VIS-6).
async function getVisibleMedia(id, user) {
  const media = await mediaRepo.findMediaById(id)
  const album = media && (await albumsRepo.findAlbumById(media.albumId))
  if (!album || !canViewAlbum(user, album)) {
    throw new HttpError(404, `Media ${id} not found`)
  }
  return { media, album }
}

// ---- Operations ----

export async function listAlbumMedia(albumId, user) {
  await getVisibleAlbum(albumId, user) // 404 if missing or private
  return mediaRepo.listMediaByAlbum(albumId)
}

export async function getMedia(id, user) {
  const { media } = await getVisibleMedia(id, user)
  return media
}

// For GET /uploads/:filename: the media record behind a file, if `user`
// may see it (VIS-5). Same idea as getVisibleMedia, looked up by file name.
export async function getMediaFile(filename, user) {
  const media = await mediaRepo.findMediaByFilename(filename)
  const album = media && (await albumsRepo.findAlbumById(media.albumId))
  if (!album || !canViewAlbum(user, album)) {
    throw new HttpError(404, 'File not found')
  }
  return media
}

// Record a file that multer has just saved to disk (req.file).
// The permission check (getEditableAlbum) already ran in the route,
// BEFORE the upload was accepted.
export async function addUploadedMedia(albumId, file) {
  try {
    return await mediaRepo.insertMedia({
      albumId,
      type: ALLOWED_TYPES[file.mimetype].kind,
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    })
  } catch (err) {
    // The file is already on disk. If we can't record it, remove it again —
    // otherwise it becomes an orphan that takes space forever.
    await deleteFile(file.filename)

    // The album was deleted while the file was uploading.
    if (err.code === FOREIGN_KEY_VIOLATION) {
      throw new HttpError(404, `Album ${albumId} not found`)
    }
    throw err
  }
}

export async function deleteMedia(id, user) {
  const { media, album } = await getVisibleMedia(id, user) // 404
  if (!canEditAlbum(user, album)) {
    throw new HttpError(403, 'Only the album owner can delete its media')
  }

  // Same order as deleting an album: database row first, then the file.
  const changes = await mediaRepo.deleteMediaById(id)
  if (changes === 0) {
    // Another request deleted it between the lookup and now.
    throw new HttpError(404, `Media ${id} not found`)
  }

  await deleteFile(media.filename)
}
