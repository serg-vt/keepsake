import { pool } from '../db/index.js'

// SQL for the media table. See albumsRepository.js for the general ideas
// ($1 placeholders, the optional `db` argument, snake_case → camelCase).

function toMedia(row) {
  return {
    id: row.id,
    albumId: row.album_id,
    type: row.type,
    filename: row.filename,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: Number(row.size), // BIGINT arrives as a string; file sizes fit in a Number
    url: `/uploads/${row.filename}`,
    createdAt: row.created_at,
  }
}

// All media of one album in upload order (oldest first), like a folder.
export async function listMediaByAlbum(albumId, db = pool) {
  const { rows } = await db.query('SELECT * FROM media WHERE album_id = $1 ORDER BY created_at, id', [albumId])
  return rows.map(toMedia)
}

export async function findMediaById(id, db = pool) {
  const { rows } = await db.query('SELECT * FROM media WHERE id = $1', [id])
  return rows[0] ? toMedia(rows[0]) : undefined
}

// Used by the file route (GET /uploads/:filename). `filename` is UNIQUE,
// and PostgreSQL creates an index for every UNIQUE column, so this is fast.
export async function findMediaByFilename(filename, db = pool) {
  const { rows } = await db.query('SELECT * FROM media WHERE filename = $1', [filename])
  return rows[0] ? toMedia(rows[0]) : undefined
}

// Just the file names — needed to delete an album's files from disk.
export async function listFilenamesByAlbum(albumId, db = pool) {
  const { rows } = await db.query('SELECT filename FROM media WHERE album_id = $1', [albumId])
  return rows.map((row) => row.filename)
}

// The file names of ALL media in all albums of one user (account deletion).
export async function listFilenamesByOwner(ownerId, db = pool) {
  const { rows } = await db.query(
    `SELECT m.filename FROM media m
     JOIN albums a ON a.id = m.album_id
     WHERE a.owner_id = $1`,
    [ownerId],
  )
  return rows.map((row) => row.filename)
}

// id and created_at come from the column DEFAULTs; RETURNING * gives us the new row.
export async function insertMedia(media, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO media (album_id, type, filename, original_name, mime_type, size)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [media.albumId, media.type, media.filename, media.originalName, media.mimeType, media.size],
  )
  return toMedia(rows[0])
}

export async function deleteMediaById(id, db = pool) {
  const { rowCount } = await db.query('DELETE FROM media WHERE id = $1', [id])
  return rowCount
}
