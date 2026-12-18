import { config } from '../config.js'
import { transaction } from '../db/index.js'
import { HttpError } from '../errors.js'
import { sendMail } from '../mail/mailer.js'
import { passwordChangedMessage, resetPasswordMessage } from '../mail/templates.js'
import * as emailTokensRepo from '../repositories/emailTokensRepository.js'
import * as sessionsRepo from '../repositories/sessionsRepository.js'
import * as usersRepo from '../repositories/usersRepository.js'
import { hashPassword } from '../security/passwords.js'
import { generateToken, hashToken } from '../security/tokens.js'

// Password reset (AUTH-9, AUTH-10). The same one-time link idea as email
// verification (same table, different `purpose`):
//
//   1. "Forgot password" → we email a link with a random token
//   2. the link opens a form → new password + the token go to the server
//   3. we check the token, set the new password and log out every session
//
// Being able to read the email = being allowed to set a new password. So
// the whole account is only as safe as the user's inbox, and that's why
// the link expires after just 30 minutes and works once.

const PURPOSE = 'reset_password'
const LINK_INVALID = 'This password reset link is no longer valid. Request a new one.'

const nameOf = (user) => user.displayName ?? user.username

// "Forgot password" (AUTH-9). Does nothing for unknown emails, and the
// route answers the same either way (no user enumeration).
export async function requestPasswordReset(email) {
  const user = await usersRepo.findUserByEmail(email)
  if (!user) return

  const token = generateToken()
  const expiresAt = new Date(Date.now() + config.resetPasswordTtlMinutes * 60 * 1000)

  // Only the newest link works: requesting twice cancels the first one.
  await emailTokensRepo.deleteUnusedEmailTokens(user.id, PURPOSE)
  await emailTokensRepo.insertEmailToken({ tokenHash: hashToken(token), userId: user.id, purpose: PURPOSE, expiresAt })
  await emailTokensRepo.deleteExpiredEmailTokens() // housekeeping

  const url = `${config.appUrl}/reset-password?token=${token}`
  await sendMail({
    to: user.email,
    ...resetPasswordMessage({ name: nameOf(user), url, minutes: config.resetPasswordTtlMinutes }),
  })
}

// For the reset page: is this link still usable? Lets the page say "link
// expired" BEFORE the user types a new password.
export async function checkResetToken(token) {
  const emailToken = await emailTokensRepo.findUsableEmailToken(hashToken(token), PURPOSE)
  if (!emailToken) throw new HttpError(410, LINK_INVALID)
  return { expiresAt: emailToken.expiresAt }
}

// Set the new password (AUTH-9) and log out everywhere (AUTH-10).
export async function resetPassword(token, newPassword) {
  // Hash first, OUTSIDE the transaction: scrypt takes ~0.3 s, and there's
  // no reason to hold a database connection and a row lock that long.
  const passwordHash = await hashPassword(newPassword)

  const userId = await transaction(async (client) => {
    const emailToken = await emailTokensRepo.findUsableEmailToken(hashToken(token), PURPOSE, { forUpdate: true }, client)
    if (!emailToken) throw new HttpError(410, LINK_INVALID)

    await emailTokensRepo.markEmailTokenUsed(emailToken.id, client)
    await usersRepo.updatePasswordHash(emailToken.userId, passwordHash, client)

    // AUTH-10: whoever was logged in before — maybe the person who learned
    // the old password — is logged out now, on every device.
    await sessionsRepo.deleteUserSessions(emailToken.userId, client)

    // The link came by email, so using it proves the user owns the address:
    // an unverified account counts as verified from now on (AUTH-8).
    await usersRepo.markEmailVerified(emailToken.userId, client)

    // Other reset links still in the inbox stop working.
    await emailTokensRepo.deleteUnusedEmailTokens(emailToken.userId, PURPOSE, client)
    return emailToken.userId
  })

  // After COMMIT: tell the owner. A failed email mustn't undo the reset.
  try {
    const user = await usersRepo.findUserById(userId)
    await sendMail({ to: user.email, ...passwordChangedMessage({ name: nameOf(user) }) })
  } catch (err) {
    console.error(`[mail] could not send the "password changed" email: ${err.message}`)
  }
}
