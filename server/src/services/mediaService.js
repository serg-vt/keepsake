import { HttpError } from '../errors.js'
import { ALLOWED_TYPES } from '../mediaTypes.js'
import * as mediaRepo from '../repositories/mediaRepository.js'
import { deleteFile } from '../storage.js'
import { getAlbum } from './albumsService.js'

// Rules for media items. See albumsService.js for what a service is.

// PostgreSQL error code for "foreign key violation" (the referenced row,
// here the album, doesn't exist). Full list: postgresql.org/docs/current/errcodes-appendix.html
const FOREIGN_KEY_VIOLATION = '23503'

export async function listAlbumMedia(albumId) {
  await getAlbum(albumId) // throws 404 if the album doesn't exist
  return mediaRepo.listMediaByAlbum(albumId)
}

export async function getMedia(id) {
  const media = await mediaRepo.findMediaById(id)
  if (!media) throw new HttpError(404, `Media ${id} not found`)
  return media
}

// Record a file that multer has just saved to disk (req.file).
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

export async function deleteMedia(id) {
  const media = await getMedia(id) // 404 if unknown

  // Same order as deleting an album: database row first, then the file.
  const changes = await mediaRepo.deleteMediaById(id)
  if (changes === 0) {
    // Another request deleted it between getMedia() and now.
    throw new HttpError(404, `Media ${id} not found`)
  }

  await deleteFile(media.filename)
}
