import { pool } from '../db/index.js'

// SQL for the users table.
//
// Note: toUser() never includes password_hash. The hash is only ever read
// by findCredentialsByEmail(), used by the login code — so it can't leak
// into an API response by accident.

function toUser(row) {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    displayName: row.display_name, // null = not set (show username instead)
    role: row.role,
    emailVerifiedAt: row.email_verified_at,
    createdAt: row.created_at,
  }
}

const USER_COLUMNS = 'id, email, username, display_name, role, email_verified_at, created_at'

export async function insertUser(user, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO users (email, username, display_name, password_hash, role, email_verified_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${USER_COLUMNS}`,
    [user.email, user.username, user.displayName, user.passwordHash, user.role, user.emailVerifiedAt],
  )
  return toUser(rows[0])
}

export async function findUserById(id, db = pool) {
  const { rows } = await db.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id])
  return rows[0] ? toUser(rows[0]) : undefined
}

// For "resend verification email": find a user by email, case-insensitively.
export async function findUserByEmail(email, db = pool) {
  const { rows } = await db.query(`SELECT ${USER_COLUMNS} FROM users WHERE lower(email) = lower($1)`, [email])
  return rows[0] ? toUser(rows[0]) : undefined
}

// Mark the email as verified (AUTH-8). COALESCE keeps the ORIGINAL time if
// it was already verified: COALESCE(a, b) = a, or b when a is NULL.
export async function markEmailVerified(id, db = pool) {
  await db.query('UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $1', [id])
}

// Replace the password hash (password reset). The hash is made by the
// service; this module never sees a plain password.
export async function updatePasswordHash(id, passwordHash, db = pool) {
  await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash])
}

// Set or clear (null) the display name (USR-2). RETURNING gives us the
// updated user without a second query.
export async function updateDisplayName(id, displayName, db = pool) {
  const { rows } = await db.query(`UPDATE users SET display_name = $2 WHERE id = $1 RETURNING ${USER_COLUMNS}`, [
    id,
    displayName,
  ])
  return rows[0] ? toUser(rows[0]) : undefined
}

// For "confirm with your password" (account deletion): only the hash.
export async function findPasswordHashById(id, db = pool) {
  const { rows } = await db.query('SELECT password_hash FROM users WHERE id = $1', [id])
  return rows[0]?.password_hash
}

// Lock every admin's row until the transaction ends and return how many
// there are. Used by "the last admin can't delete themselves": two admins
// deleting their accounts at the same moment would both see "there's
// another admin" without the lock, and the site would end up with none.
// (PostgreSQL doesn't allow FOR UPDATE together with COUNT(), so we lock
// the rows and count them in JavaScript.)
export async function lockAdmins(db = pool) {
  const { rows } = await db.query("SELECT id FROM users WHERE role = 'admin' FOR UPDATE")
  return rows.length
}

// Deletes the user. ON DELETE rules in the migrations do the rest:
//   CASCADE  → their albums (and through them, media rows), sessions,
//              pending email links
//   SET NULL → invites they created or used keep existing, without a name
export async function deleteUser(id, db = pool) {
  const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id])
  return rowCount
}

// The user behind a (not yet expired) session — runs on EVERY request, so
// it's one query: JOIN combines each session row with its user row.
export async function findUserBySession(tokenHash, db = pool) {
  const { rows } = await db.query(
    `SELECT u.id, u.email, u.username, u.display_name, u.role, u.email_verified_at, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash],
  )
  return rows[0] ? toUser(rows[0]) : undefined
}

// For login only: the user plus their password hash.
// lower(email) = lower($1) matches the unique index on lower(email), so
// the lookup is both case-insensitive and fast.
export async function findCredentialsByEmail(email, db = pool) {
  const { rows } = await db.query(`SELECT ${USER_COLUMNS}, password_hash FROM users WHERE lower(email) = lower($1)`, [
    email,
  ])
  if (!rows[0]) return undefined
  return { user: toUser(rows[0]), passwordHash: rows[0].password_hash }
}
