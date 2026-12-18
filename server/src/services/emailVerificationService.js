import { config } from '../config.js'
import { transaction } from '../db/index.js'
import { HttpError } from '../errors.js'
import { sendMail } from '../mail/mailer.js'
import { verifyEmailMessage } from '../mail/templates.js'
import * as emailTokensRepo from '../repositories/emailTokensRepository.js'
import * as usersRepo from '../repositories/usersRepository.js'
import { generateToken, hashToken } from '../security/tokens.js'

// Email verification (AUTH-8): prove that the person owns the address.
//
//   1. registration → we email a link with a random token: /verify-email?token=…
//   2. only the owner of the inbox can see that link
//   3. they open it → the page sends the token back → we mark the email verified
//
// Like everywhere else, only the token's HASH is stored (NFR-6).

const PURPOSE = 'verify_email'
const LINK_INVALID = 'This verification link is no longer valid. Log in to get a new one.'

// Email a fresh verification link to `user`. Older unused links stop working.
export async function sendVerificationEmail(user) {
  const token = generateToken()
  const expiresAt = new Date(Date.now() + config.verifyEmailTtlHours * 60 * 60 * 1000)

  await emailTokensRepo.deleteUnusedEmailTokens(user.id, PURPOSE)
  await emailTokensRepo.insertEmailToken({ tokenHash: hashToken(token), userId: user.id, purpose: PURPOSE, expiresAt })
  await emailTokensRepo.deleteExpiredEmailTokens() // housekeeping

  const url = `${config.appUrl}/verify-email?token=${token}`
  const name = user.displayName ?? user.username
  await sendMail({ to: user.email, ...verifyEmailMessage({ name, url, hours: config.verifyEmailTtlHours }) })
}

// "Send me a new link" (AUTH-8). Does nothing for unknown or already
// verified emails — and the caller can't tell the difference: the route
// gives the same answer either way (no user enumeration, see routes/auth.js).
export async function resendVerificationEmail(email) {
  const user = await usersRepo.findUserByEmail(email)
  if (!user || user.emailVerifiedAt) return
  await sendVerificationEmail(user)
}

// The link was opened: check the token and mark the email verified.
// In a transaction with the token row locked, so the same link can't be
// used twice at the same moment.
export function verifyEmail(token) {
  return transaction(async (client) => {
    const emailToken = await emailTokensRepo.findUsableEmailToken(hashToken(token), PURPOSE, { forUpdate: true }, client)
    if (!emailToken) throw new HttpError(410, LINK_INVALID)

    await emailTokensRepo.markEmailTokenUsed(emailToken.id, client)
    await usersRepo.markEmailVerified(emailToken.userId, client)
    // Other links still in the inbox (from "resend") are no longer needed.
    await emailTokensRepo.deleteUnusedEmailTokens(emailToken.userId, PURPOSE, client)
  })
}
