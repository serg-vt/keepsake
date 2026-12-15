import { createHash, randomBytes } from 'node:crypto'

// Random tokens for sessions (and later invites, email verification and
// password resets).
//
// 32 random bytes = 256 bits: impossible to guess. base64url makes it safe
// to put in a cookie or a URL (no +, / or =).
export function generateToken() {
  return randomBytes(32).toString('base64url')
}

// We store only a hash of each token in the database (NFR-6).
//
// Unlike passwords, a FAST hash (SHA-256) is fine here: a token has 256 bits
// of randomness, so trying all possibilities is hopeless no matter how fast
// each guess is. Passwords are short and guessable — that's why they need
// slow scrypt instead.
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}
