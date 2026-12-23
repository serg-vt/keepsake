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
    visibility: row.visibility, // 'public' | 'private'
    // COUNT() returns a BIGINT, which `pg` gives us as a STRING (JavaScript
    // numbers can't hold every 64-bit integer). Our counts are small, so
    // converting to a Number is safe.
    mediaCount: Number(row.media_count),
    // The owner as OTHER users may see them: never the email (USR-3).
    owner: {
      id: row.owner_id,
      username: row.owner_username,
      displayName: row.owner_display_name, // already falls back to the username (USR-4)
    },
    createdAt: row.created_at, // a JS Date; res.json() turns it into an ISO string
  }
}

// JOIN users: every album has an owner, so a plain JOIN is right here.
// LEFT JOIN media keeps albums that have no media (they'd vanish with a
// plain JOIN); COUNT(m.id) then counts 0 for them.
// COALESCE(a, b) returns the first non-NULL value: the display name if set,
// otherwise the username. GROUP BY gives one row per album.
const SELECT_ALBUMS = `
  SELECT a.id, a.name, a.visibility, a.created_at, COUNT(m.id) AS media_count,
         u.id AS owner_id, u.username AS owner_username,
         COALESCE(u.display_name, u.username) AS owner_display_name
  FROM albums a
  JOIN users u ON u.id = a.owner_id
  LEFT JOIN media m ON m.album_id = a.id
`
const GROUP_BY = 'GROUP BY a.id, u.id'

// The albums `viewer` may see: all public ones plus their own (VIS-3, VIS-4).
//
// This is the same rule as canViewAlbum() in permissions.js, but written
// in SQL. For a LIST we filter in the database rather than loading every
// album and filtering in JavaScript: the database only returns what's
// needed, and it will keep working once the list is paginated (fetching
// "20 albums, then drop the private ones" would give pages of random size).
// The price is having the rule in two places, so keep them in sync.
export async function listAlbumsVisibleTo(viewer, db = pool) {
  // a.id breaks ties between albums created at exactly the same moment.
  const { rows } = await db.query(
    `${SELECT_ALBUMS}
     WHERE a.visibility = 'public' OR a.owner_id = $1
     ${GROUP_BY}
     ORDER BY a.created_at DESC, a.id DESC`,
    [viewer.id],
  )
  return rows.map(toAlbum)
}

export async function findAlbumById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_ALBUMS} WHERE a.id = $1 ${GROUP_BY}`, [id])
  return rows[0] ? toAlbum(rows[0]) : undefined
}

// The database fills in id and created_at (column DEFAULTs).
// Returns just the new id; the service then loads the full album (with
// its owner's name, which RETURNING can't give us without a JOIN).
export async function insertAlbum({ name, ownerId }, db = pool) {
  const { rows } = await db.query('INSERT INTO albums (name, owner_id) VALUES ($1, $2) RETURNING id', [name, ownerId])
  return rows[0].id
}

// Change the name and/or visibility. A field that is `undefined` is left
// as it is: we pass NULL for it, and COALESCE(NULL, name) keeps the
// current value. (Both columns are NOT NULL, so NULL never means "clear".)
// rowCount = number of rows affected. 0 means "no album with that id",
// which lets the caller answer 404.
export async function updateAlbum(id, { name, visibility }, db = pool) {
  const { rowCount } = await db.query(
    `UPDATE albums
     SET name = COALESCE($1, name), visibility = COALESCE($2, visibility)
     WHERE id = $3`,
    [name ?? null, visibility ?? null, id],
  )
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
