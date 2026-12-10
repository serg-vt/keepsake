import { getDb } from '../db/index.js'

// Repository = the ONLY place that knows SQL for a table.
// Services call these functions and never write SQL themselves, so if the
// database changes (e.g. SQLite → PostgreSQL) only this layer changes.
//
// SECURITY: values are never glued into the SQL string. Each `?` is a
// placeholder and the value is passed separately to .run()/.get()/.all().
// The database treats it strictly as data, so a name like
//   "x'); DROP TABLE albums; --"
// is stored as a funny album name instead of being executed (SQL injection).

// Database rows use snake_case columns; our API uses camelCase.
function toAlbum(row) {
  return {
    id: row.id,
    name: row.name,
    mediaCount: row.media_count,
    createdAt: row.created_at,
  }
}

// LEFT JOIN keeps albums that have no media (they'd vanish with a plain
// JOIN); COUNT(m.id) then counts 0 for them. GROUP BY gives one row per album.
const SELECT_ALBUMS = `
  SELECT a.id, a.name, a.created_at, COUNT(m.id) AS media_count
  FROM albums a
  LEFT JOIN media m ON m.album_id = a.id
`

export function listAlbums() {
  const rows = getDb()
    // rowid breaks ties between albums created in the same millisecond.
    .prepare(`${SELECT_ALBUMS} GROUP BY a.id ORDER BY a.created_at DESC, a.rowid DESC`)
    .all()
  return rows.map(toAlbum)
}

export function findAlbumById(id) {
  const row = getDb().prepare(`${SELECT_ALBUMS} WHERE a.id = ? GROUP BY a.id`).get(id)
  return row ? toAlbum(row) : undefined
}

export function insertAlbum({ id, name, createdAt }) {
  getDb().prepare('INSERT INTO albums (id, name, created_at) VALUES (?, ?, ?)').run(id, name, createdAt)
}

// .run() returns { changes } = number of rows affected. 0 means "no album
// with that id", which lets the caller answer 404.
export function updateAlbumName(id, name) {
  return getDb().prepare('UPDATE albums SET name = ? WHERE id = ?').run(name, id).changes
}

// Media rows are removed automatically by ON DELETE CASCADE.
export function deleteAlbum(id) {
  return getDb().prepare('DELETE FROM albums WHERE id = ?').run(id).changes
}
