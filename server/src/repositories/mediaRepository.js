import { getDb } from '../db/index.js'

// SQL for the media table. See albumsRepository.js for the general ideas
// (placeholders, snake_case → camelCase).

function toMedia(row) {
  return {
    id: row.id,
    albumId: row.album_id,
    type: row.type,
    filename: row.filename,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: row.size,
    url: `/uploads/${row.filename}`,
    createdAt: row.created_at,
  }
}

// All media of one album in upload order (oldest first), like a folder.
export function listMediaByAlbum(albumId) {
  const rows = getDb()
    .prepare('SELECT * FROM media WHERE album_id = ? ORDER BY created_at, rowid')
    .all(albumId)
  return rows.map(toMedia)
}

export function findMediaById(id) {
  const row = getDb().prepare('SELECT * FROM media WHERE id = ?').get(id)
  return row ? toMedia(row) : undefined
}

// Just the file names — needed to delete an album's files from disk.
export function listFilenamesByAlbum(albumId) {
  return getDb()
    .prepare('SELECT filename FROM media WHERE album_id = ?')
    .all(albumId)
    .map((row) => row.filename)
}

export function insertMedia(media) {
  getDb()
    .prepare(
      `INSERT INTO media (id, album_id, type, filename, original_name, mime_type, size, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      media.id,
      media.albumId,
      media.type,
      media.filename,
      media.originalName,
      media.mimeType,
      media.size,
      media.createdAt,
    )
}

export function deleteMediaById(id) {
  return getDb().prepare('DELETE FROM media WHERE id = ?').run(id).changes
}
