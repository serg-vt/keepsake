import { transaction } from '../db/index.js'
import { HttpError } from '../errors.js'
import * as mediaRepo from '../repositories/mediaRepository.js'
import * as usersRepo from '../repositories/usersRepository.js'
import { verifyPassword } from '../security/passwords.js'
import { deleteFile } from '../storage.js'

// The logged-in user's own account: settings (USR-2) and deletion (USR-5).
// Every function works on `user` = req.user, so a user can only ever
// change THEIR account: there's no user id in the URL to tamper with.

// USR-2: set, change or clear (null) the display name.
export async function updateProfile(user, { displayName }) {
  const updated = await usersRepo.updateDisplayName(user.id, displayName)
  // Can only happen if the account was deleted a moment ago (another tab).
  if (!updated) throw new HttpError(404, 'Account not found')
  return updated
}

// USR-5: delete the account and everything in it, after checking the
// password.
//
// Why ask for the password when the user is already logged in? A session
// can be "borrowed": a laptop left unlocked, a stolen cookie. Destructive,
// irreversible actions ask for proof that it's really the owner.
export async function deleteAccount(user, password) {
  const passwordHash = await usersRepo.findPasswordHashById(user.id)
  if (!passwordHash || !(await verifyPassword(password, passwordHash))) {
    // Not 401: in our app 401 means "you're not logged in" (the React app
    // logs you out on a 401). They ARE logged in; the password is just wrong.
    throw new HttpError(403, 'Incorrect password', {
      details: [{ field: 'password', message: 'Incorrect password' }],
    })
  }

  // 1. The database, in one transaction: either everything is deleted or
  //    nothing is.
  const filenames = await transaction(async (client) => {
    // ADM-7 (needed already now, so the site never ends up without an
    // admin): the last admin can't delete their own account.
    if (user.role === 'admin') {
      const admins = await usersRepo.lockAdmins(client)
      if (admins <= 1) {
        throw new HttpError(409, "You're the only admin, so your account can't be deleted.")
      }
    }

    // Collect the file names BEFORE deleting: afterwards the rows are gone.
    const names = await mediaRepo.listFilenamesByOwner(user.id, client)
    // One DELETE: albums, media rows, sessions and email links follow via
    // ON DELETE CASCADE (see deleteUser in the repository).
    await usersRepo.deleteUser(user.id, client)
    return names
  })

  // 2. Then the files, after COMMIT, in the same order and for the same
  //    reason as deleting an album (see albumsService.deleteAlbum): a
  //    leftover file is harmless, a row pointing to a missing file is not.
  const results = await Promise.allSettled(filenames.map(deleteFile))
  const failed = results.filter((result) => result.status === 'rejected')
  for (const result of failed) {
    console.error('[account] could not delete file:', result.reason)
  }
  console.log(`[account] deleted user ${user.id} and ${filenames.length - failed.length} file(s)`)
}
