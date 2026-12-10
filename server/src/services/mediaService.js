import { randomUUID } from 'node:crypto'
import { HttpError } from '../errors.js'
import { ALLOWED_TYPES } from '../mediaTypes.js'
import * as mediaRepo from '../repositories/mediaRepository.js'
import { deleteFile } from '../storage.js'
import { getAlbum } from './albumsService.js'

// Rules for media items. See albumsService.js for what a service is.

export function listAlbumMedia(albumId) {
  getAlbum(albumId) // throws 404 if the album doesn't exist
  return mediaRepo.listMediaByAlbum(albumId)
}

export function getMedia(id) {
  const media = mediaRepo.findMediaById(id)
  if (!media) throw new HttpError(404, `Media ${id} not found`)
  return media
}

// Record a file that multer has just saved to disk (req.file).
export async function addUploadedMedia(albumId, file) {
  const media = {
    id: randomUUID(),
    albumId,
    type: ALLOWED_TYPES[file.mimetype].kind,
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    createdAt: new Date().toISOString(),
  }

  try {
    mediaRepo.insertMedia(media)
  } catch (err) {
    // The file is already on disk. If we can't record it, remove it again —
    // otherwise it becomes an orphan that takes space forever.
    await deleteFile(file.filename)

    // Most likely cause: the album was deleted while the file was uploading
    // (the foreign key check fails). getAlbum() then throws a proper 404;
    // if the album does exist, it was something else — re-throw that.
    getAlbum(albumId)
    throw err
  }

  return media
}

export async function deleteMedia(id) {
  const media = getMedia(id) // 404 if unknown

  // Same order as deleting an album: database row first, then the file.
  const changes = mediaRepo.deleteMediaById(id)
  if (changes === 0) {
    // Another request deleted it between getMedia() and now.
    throw new HttpError(404, `Media ${id} not found`)
  }

  await deleteFile(media.filename)
}
