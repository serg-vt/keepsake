import { pool } from '../db/index.js'

// SQL for the sessions table. Only token HASHES are stored, never tokens.

export async function insertSession({ tokenHash, userId, expiresAt }, db = pool) {
  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    tokenHash,
    userId,
    expiresAt,
  ])
}

// (Looking up the user behind a session lives in usersRepository.js —
// findUserBySession — because it returns a user.)

export async function deleteSession(tokenHash, db = pool) {
  await db.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash])
}

// Housekeeping: expired sessions are useless; remove them now and then.
export async function deleteExpiredSessions(db = pool) {
  await db.query('DELETE FROM sessions WHERE expires_at <= now()')
}
