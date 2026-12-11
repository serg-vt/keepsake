import { pool } from '../db/index.js'

// Repository = the ONLY place that knows SQL for a table.
// Services call these functions and never write SQL themselves, so if the
// database changes (as it did: SQLite → PostgreSQL) only this layer changes.
//
// SECURITY: values are never glued into the SQL string. $1, $2 … are
// placeholders and the values are passed separately in an array.
// The database treats them strictly as data, so a name like
//   "x'); DROP TABLE albums; --"
// is stored as a funny album name instead of being executed (SQL injection).
//
// Every function takes an optional `db` argument: by default queries run
// on the pool, but inside a transaction the service passes the
// transaction's client instead (see transaction() in db/index.js).

// Database rows use snake_case columns; our API uses camelCase.
function toAlbum(row) {
  return {
    id: row.id,
    name: row.name,
    // COUNT() returns a BIGINT, which `pg` gives us as a STRING (JavaScript
    // numbers can't hold every 64-bit integer). Our counts are small, so
    // converting to a Number is safe.
    mediaCount: Number(row.media_count),
    createdAt: row.created_at, // a JS Date; res.json() turns it into an ISO string
  }
}

// LEFT JOIN keeps albums that have no media (they'd vanish with a plain
// JOIN); COUNT(m.id) then counts 0 for them. GROUP BY gives one row per album.
const SELECT_ALBUMS = `
  SELECT a.id, a.name, a.created_at, COUNT(m.id) AS media_count
  FROM albums a
  LEFT JOIN media m ON m.album_id = a.id
`

export async function listAlbums(db = pool) {
  // a.id breaks ties between albums created at exactly the same moment.
  const { rows } = await db.query(`${SELECT_ALBUMS} GROUP BY a.id ORDER BY a.created_at DESC, a.id DESC`)
  return rows.map(toAlbum)
}

export async function findAlbumById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_ALBUMS} WHERE a.id = $1 GROUP BY a.id`, [id])
  return rows[0] ? toAlbum(rows[0]) : undefined
}

// The database fills in id and created_at (column DEFAULTs).
// RETURNING hands the new row straight back — no second query needed.
export async function insertAlbum({ name }, db = pool) {
  const { rows } = await db.query('INSERT INTO albums (name) VALUES ($1) RETURNING id, name, created_at', [name])
  return toAlbum({ ...rows[0], media_count: 0 })
}

// rowCount = number of rows affected. 0 means "no album with that id",
// which lets the caller answer 404.
export async function updateAlbumName(id, name, db = pool) {
  const { rowCount } = await db.query('UPDATE albums SET name = $1 WHERE id = $2', [name, id])
  return rowCount
}

// Lock the album's row until the surrounding transaction ends (FOR UPDATE).
// Meanwhile, any upload into this album waits, because adding a media row
// must check the album still exists (the foreign key). Returns false if
// there's no such album.
export async function lockAlbum(id, db = pool) {
  const { rowCount } = await db.query('SELECT 1 FROM albums WHERE id = $1 FOR UPDATE', [id])
  return rowCount > 0
}

// Media rows are removed automatically by ON DELETE CASCADE.
export async function deleteAlbum(id, db = pool) {
  const { rowCount } = await db.query('DELETE FROM albums WHERE id = $1', [id])
  return rowCount
}
