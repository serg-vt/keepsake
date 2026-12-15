import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

// Password hashing with scrypt, built into Node (NFR-1).
//
// Why not just SHA-256? Fast hashes are BAD for passwords: a stolen
// database could be attacked with billions of guesses per second.
// scrypt is deliberately SLOW and memory-hungry (~128 MB per hash with the
// settings below), so each guess is expensive for an attacker — while one
// hash per login is still quick enough for us (a fraction of a second).
//
// promisify() turns the callback-style crypto.scrypt into a Promise-returning
// function. It runs on Node's thread pool, so it doesn't block other requests.
const scryptAsync = promisify(scrypt)

// OWASP's recommended scrypt settings: N = CPU/memory cost, r = block size,
// p = parallelism. maxmem must be raised above Node's 32 MB default.
const N = 2 ** 17
const r = 8
const p = 1
const KEY_LENGTH = 64
const MAXMEM = 256 * 1024 * 1024

// Returns a self-describing string: scrypt$N$r$p$<salt>$<hash>
//
// The SALT is random per password, so two users with the same password get
// different hashes, and precomputed "rainbow tables" are useless.
// Storing N/r/p alongside means we can raise the cost later without
// breaking existing hashes.
export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH, { N, r, p, maxmem: MAXMEM })
  return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$')
}

export async function verifyPassword(password, stored) {
  const [algorithm, n, rr, pp, saltB64, keyB64] = stored.split('$')
  if (algorithm !== 'scrypt') return false

  const expected = Buffer.from(keyB64, 'base64')
  const actual = await scryptAsync(password.normalize('NFKC'), Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(n),
    r: Number(rr),
    p: Number(pp),
    maxmem: MAXMEM,
  })

  // timingSafeEqual takes the same time no matter WHERE the bytes differ.
  // A normal === comparison stops at the first difference, and an attacker
  // measuring response times could learn the hash byte by byte.
  return timingSafeEqual(actual, expected)
}

// A real hash of a random password, made once on first use. When someone
// logs in with an unknown email, we still verify against this, so the
// response takes as long as for a real account — otherwise the speed of the
// "invalid email or password" answer would reveal which emails exist (AUTH-5).
let dummyHash
export async function getDummyHash() {
  dummyHash ??= await hashPassword(randomBytes(16).toString('hex'))
  return dummyHash
}
