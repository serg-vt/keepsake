import { config } from '../config.js'
import { HttpError } from '../errors.js'
import * as sessionsRepo from '../repositories/sessionsRepository.js'
import * as usersRepo from '../repositories/usersRepository.js'
import { getDummyHash, verifyPassword } from '../security/passwords.js'
import { generateToken, hashToken } from '../security/tokens.js'

// Login sessions.
//
// How it works:
//   1. login: check email + password → create a random token, store its
//      HASH in the sessions table, give the TOKEN to the browser (cookie).
//   2. every request: the browser sends the cookie back automatically →
//      hash it → look up the session → we know who the user is.
//   3. logout: delete the session row. The token becomes worthless.
//
// (The alternative, JWT, puts signed user data in the cookie instead of a
// database row. It saves a query per request, but a JWT can't be revoked
// before it expires — and we need "log out everywhere" for AUTH-10.)

// Same message for unknown email AND wrong password (AUTH-5), so attackers
// can't use the login form to find out who has an account.
const INVALID_CREDENTIALS = 'Invalid email or password'

export async function login({ email, password }) {
  const credentials = await usersRepo.findCredentialsByEmail(email)

  // Always run the (slow) password check, even for unknown emails — see
  // getDummyHash() for why.
  const passwordOk = await verifyPassword(password, credentials?.passwordHash ?? (await getDummyHash()))

  if (!credentials || !passwordOk) {
    throw new HttpError(401, INVALID_CREDENTIALS)
  }

  const token = generateToken()
  const expiresAt = new Date(Date.now() + config.sessionTtlDays * 24 * 60 * 60 * 1000)
  await sessionsRepo.insertSession({ tokenHash: hashToken(token), userId: credentials.user.id, expiresAt })

  // Cheap housekeeping while we're here.
  await sessionsRepo.deleteExpiredSessions()

  return { user: credentials.user, token, expiresAt }
}

export async function logout(token) {
  await sessionsRepo.deleteSession(hashToken(token))
}

// Who does this session token belong to? undefined if unknown or expired.
export function getUserBySessionToken(token) {
  return usersRepo.findUserBySession(hashToken(token))
}
