import { config } from '../config.js'
import { transaction } from '../db/index.js'
import { HttpError } from '../errors.js'
import * as invitesRepo from '../repositories/invitesRepository.js'
import { generateToken, hashToken } from '../security/tokens.js'
import { sendVerificationEmail } from './emailVerificationService.js'
import { createUser } from './usersService.js'

// Invite links (INV-1 … INV-5) and registration with them (AUTH-1).

// One message for unknown, expired, used and revoked links (INV-4): the
// visitor can't do anything differently in either case, and we don't tell
// strangers which tokens once existed.
const INVITE_INVALID = 'This invite link is no longer valid'

function inviteUrl(token) {
  return `${config.appUrl}/register?invite=${token}`
}

export async function createInvite(adminUser) {
  const token = generateToken()
  const expiresAt = new Date(Date.now() + config.inviteTtlHours * 60 * 60 * 1000)
  const invite = await invitesRepo.insertInvite({ tokenHash: hashToken(token), createdBy: adminUser.id, expiresAt })

  // The ONLY time the link exists in plain form: we store just its hash,
  // so it can't be shown again later. The admin copies it now.
  return { ...invite, createdBy: adminUser.username, url: inviteUrl(token) }
}

export function listInvites() {
  return invitesRepo.listInvites()
}

export async function revokeInvite(id) {
  const revoked = await invitesRepo.revokeInvite(id)
  if (revoked) return revoked

  // Couldn't revoke — find out why, to give a useful answer.
  const invite = await invitesRepo.findInviteById(id)
  if (!invite) throw new HttpError(404, `Invite ${id} not found`)
  throw new HttpError(409, `Invite is already ${invite.status}`)
}

// For the registration page: is this link still usable? (INV-5)
export async function checkInvite(token) {
  const invite = await invitesRepo.findUsableInvite(hashToken(token))
  if (!invite) throw new HttpError(410, INVITE_INVALID)
  return { expiresAt: invite.expiresAt }
}

// Register a new user with an invite (AUTH-1). Everything happens in ONE
// transaction: lock the invite → create the user → mark the invite used.
// If anything fails (e.g. the username is taken), it's all rolled back and
// the invite stays usable, so the person can fix the form and try again.
export async function registerWithInvite({ invite: token, email, username, displayName, password }) {
  const user = await transaction(async (client) => {
    const invite = await invitesRepo.findUsableInvite(hashToken(token), { forUpdate: true }, client)
    if (!invite) throw new HttpError(410, INVITE_INVALID)

    // Not verified yet (emailVerified defaults to false): AUTH-8.
    const user = await createUser({ email, username, displayName, password }, client)
    await invitesRepo.markInviteUsed(invite.id, user.id, client)
    return user
  })

  // The verification email goes out AFTER the transaction has committed:
  //   - no email for an account that could still be rolled back
  //   - the invite row isn't kept locked while we talk to the mail server
  // If sending fails, the account still exists: the user can ask for a new
  // link from the login page, so we log the problem instead of failing.
  try {
    await sendVerificationEmail(user)
  } catch (err) {
    console.error(`[mail] could not send the verification email: ${err.message}`)
  }
  return user
}
