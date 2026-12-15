import { HttpError } from '../errors.js'
import * as usersRepo from '../repositories/usersRepository.js'
import { hashPassword } from '../security/passwords.js'

// PostgreSQL error code for "unique violation": the row would duplicate a
// value that has a UNIQUE index (here: email or username).
const UNIQUE_VIOLATION = '23505'

// Create a user. `fields` must already be validated (see validation/userFields.js).
export async function createUser({ email, username, displayName, password, role = 'user', emailVerified = false }) {
  const passwordHash = await hashPassword(password)

  try {
    return await usersRepo.insertUser({
      email,
      username,
      displayName,
      passwordHash,
      role,
      emailVerifiedAt: emailVerified ? new Date() : null,
    })
  } catch (err) {
    // Instead of checking "does this email exist?" first and inserting
    // afterwards (two requests at once could both pass the check), we let
    // the UNIQUE index decide and translate its error. err.constraint is
    // the name of the index from the migration.
    if (err.code === UNIQUE_VIOLATION) {
      const field = err.constraint === 'users_email_unique' ? 'email' : 'username'
      throw new HttpError(409, `This ${field} is already taken`, [{ field, message: `This ${field} is already taken` }])
    }
    throw err
  }
}
