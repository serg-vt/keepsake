import { pool } from '../db/index.js'

// SQL for the email_tokens table: one-time links sent by email.
// `purpose` is 'verify_email' or 'reset_password'.

function toEmailToken(row) {
  return {
    id: row.id,
    userId: row.user_id,
    purpose: row.purpose,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    usedAt: row.used_at,
  }
}

export async function insertEmailToken({ tokenHash, userId, purpose, expiresAt }, db = pool) {
  await db.query('INSERT INTO email_tokens (token_hash, user_id, purpose, expires_at) VALUES ($1, $2, $3, $4)', [
    tokenHash,
    userId,
    purpose,
    expiresAt,
  ])
}

// A token that can still be used: right purpose, not used, not expired.
// Checking the purpose matters: a verification link must never work as a
// password reset link. { forUpdate: true } locks the row (see invites).
export async function findUsableEmailToken(tokenHash, purpose, { forUpdate = false } = {}, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM email_tokens
     WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now()
     ${forUpdate ? 'FOR UPDATE' : ''}`,
    [tokenHash, purpose],
  )
  return rows[0] ? toEmailToken(rows[0]) : undefined
}

export async function markEmailTokenUsed(id, db = pool) {
  await db.query('UPDATE email_tokens SET used_at = now() WHERE id = $1', [id])
}

// Remove a user's unused links for one purpose. Called before sending a
// new link, so only the newest one works — and after a link is used, so
// older copies in the inbox stop working too.
export async function deleteUnusedEmailTokens(userId, purpose, db = pool) {
  await db.query('DELETE FROM email_tokens WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL', [userId, purpose])
}

// Housekeeping: expired links are useless.
export async function deleteExpiredEmailTokens(db = pool) {
  await db.query('DELETE FROM email_tokens WHERE expires_at <= now()')
}
