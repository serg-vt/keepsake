import { pool } from '../db/index.js'

// SQL for the invites table.

// The status isn't stored — it's derived from the timestamps, so it can
// never disagree with them (e.g. "active" but past its expiry date).
function statusOf(row) {
  if (row.revoked_at) return 'revoked'
  if (row.used_at) return 'used'
  if (row.expires_at <= new Date()) return 'expired'
  return 'active'
}

function toInvite(row) {
  return {
    id: row.id,
    status: statusOf(row),
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    usedAt: row.used_at,
    revokedAt: row.revoked_at,
    // Filled in by listInvites() (via JOIN); undefined elsewhere.
    createdBy: row.created_by_username ?? null,
    usedBy: row.used_by_username ?? null,
  }
}

// "Usable" = not used, not revoked, not expired.
const USABLE = 'used_at IS NULL AND revoked_at IS NULL AND expires_at > now()'

export async function insertInvite({ tokenHash, createdBy, expiresAt }, db = pool) {
  const { rows } = await db.query(
    'INSERT INTO invites (token_hash, created_by, expires_at) VALUES ($1, $2, $3) RETURNING *',
    [tokenHash, createdBy, expiresAt],
  )
  return toInvite(rows[0])
}

// Newest first, with the usernames of who created / used each invite.
// LEFT JOIN, because those users may be NULL (not used yet, or deleted).
export async function listInvites(db = pool) {
  const { rows } = await db.query(`
    SELECT i.*, creator.username AS created_by_username, invitee.username AS used_by_username
    FROM invites i
    LEFT JOIN users creator ON creator.id = i.created_by
    LEFT JOIN users invitee ON invitee.id = i.used_by
    ORDER BY i.created_at DESC
  `)
  return rows.map(toInvite)
}

export async function findInviteById(id, db = pool) {
  const { rows } = await db.query('SELECT * FROM invites WHERE id = $1', [id])
  return rows[0] ? toInvite(rows[0]) : undefined
}

// Find a usable invite by its token hash.
// With { forUpdate: true } the row is LOCKED until the transaction ends:
// a second registration with the same link waits here, then finds the
// invite already used, and fails. Without the lock, both could pass.
export async function findUsableInvite(tokenHash, { forUpdate = false } = {}, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM invites WHERE token_hash = $1 AND ${USABLE} ${forUpdate ? 'FOR UPDATE' : ''}`,
    [tokenHash],
  )
  return rows[0] ? toInvite(rows[0]) : undefined
}

export async function markInviteUsed(id, userId, db = pool) {
  await db.query('UPDATE invites SET used_at = now(), used_by = $2 WHERE id = $1', [id, userId])
}

// Revoke only if still usable; returns the invite, or undefined if it
// couldn't be revoked (unknown, or no longer active). Checking the state in
// the UPDATE's WHERE makes check-and-change ONE atomic step.
export async function revokeInvite(id, db = pool) {
  const { rows } = await db.query(`UPDATE invites SET revoked_at = now() WHERE id = $1 AND ${USABLE} RETURNING *`, [
    id,
  ])
  return rows[0] ? toInvite(rows[0]) : undefined
}
