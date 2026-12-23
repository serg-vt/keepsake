import { transaction } from '../db/index.js'
import { HttpError } from '../errors.js'
import * as albumsRepo from '../repositories/albumsRepository.js'
import * as mediaRepo from '../repositories/mediaRepository.js'
import { canEditAlbum, canViewAlbum } from '../permissions.js'
import { deleteFile } from '../storage.js'

// Services hold the application's rules ("an album must exist",
// "only the owner may change it", "deleting an album deletes its files"). They sit between routes and
// repositories:
//
//   route (HTTP: req/res)  →  service (rules)  →  repository (SQL)
//
// Services know nothing about HTTP requests, so the same function could be
// reused by a command-line script or a test. They do throw HttpError for
// "not found"-style failures, which is a pragmatic shortcut.
//
// Database calls are async now (PostgreSQL is a separate server), so
// every service function that touches the database is async too.

// ---- Finding an album + checking permissions ----
//
// Every album operation starts by calling ONE of these two helpers, so
// no route can forget the check (and they all fail in the same way).

// Albums leave this service with `canEdit`, so the frontend knows whether
// to show the Rename/Delete/Upload buttons. It's only a hint for the UI:
// every change is checked again on the server (NFR-2).
function forViewer(album, user) {
  return { ...album, canEdit: canEditAlbum(user, album) }
}

// The album, if `user` may SEE it. Otherwise 404 — also when it exists but
// is private: answering 403 ("forbidden") would confirm that an album
// with this id exists (VIS-6). So "not allowed to see" and "doesn't exist"
// must look exactly the same, down to the message.
export async function getVisibleAlbum(id, user) {
  const album = await albumsRepo.findAlbumById(id)
  if (!album || !canViewAlbum(user, album)) {
    throw new HttpError(404, `Album ${id} not found`)
  }
  return forViewer(album, user)
}

// The album, if `user` may CHANGE it.
//   can't see it         → 404 (as above, its existence stays secret)
//   can see, can't edit  → 403: someone else's PUBLIC album. Its existence
//                          is no secret, so an honest "not allowed" is fine.
export async function getEditableAlbum(id, user) {
  const album = await getVisibleAlbum(id, user)
  if (!album.canEdit) {
    throw new HttpError(403, 'Only the owner can change this album')
  }
  return album
}

// ---- Operations ----

export async function listAlbums(user) {
  const albums = await albumsRepo.listAlbumsVisibleTo(user)
  return albums.map((album) => forViewer(album, user))
}

// The logged-in user who creates an album becomes its owner. New albums
// are private (the column's DEFAULT, VIS-2).
export async function createAlbum({ name }, owner) {
  const id = await albumsRepo.insertAlbum({ name, ownerId: owner.id })
  return getVisibleAlbum(id, owner)
}

// Rename and/or change visibility (VIS-1): `changes` = { name?, visibility? }.
//
// "Check, then update" in two steps is safe here because the thing we
// check can't change in between: albums never change owner. (If they
// could, we'd lock the row first, as deleteAlbum does.)
export async function updateAlbum(id, changes, user) {
  await getEditableAlbum(id, user)
  const updated = await albumsRepo.updateAlbum(id, changes)
  // 0 rows = the owner deleted it a moment ago (e.g. in another tab).
  if (updated === 0) throw new HttpError(404, `Album ${id} not found`)
  return getVisibleAlbum(id, user)
}

export async function deleteAlbum(id, user) {
  await getEditableAlbum(id, user) // 404 / 403, see above


  // 1. Database first, inside a transaction (all queries use `client`):
  //    lock the album so no upload can sneak in, collect its file names,
  //    then delete it. Without the lock, a file uploaded between the
  //    SELECT and the DELETE would lose its row but keep its file.
  const filenames = await transaction(async (client) => {
    const exists = await albumsRepo.lockAlbum(id, client)
    if (!exists) throw new HttpError(404, `Album ${id} not found`)

    const names = await mediaRepo.listFilenamesByAlbum(id, client)
    await albumsRepo.deleteAlbum(id, client) // media rows go via CASCADE
    return names
  })

  // 2. Then the files. Files can't take part in a DB transaction, so we
  //    pick the safer order: if deleting a file fails now, we're left with
  //    an orphan file nobody can see (harmless, can be cleaned up later)
  //    instead of a database row pointing to a missing file (a broken image).
  //
  //    Promise.allSettled waits for ALL deletions, even if some fail
  //    (Promise.all would stop at the first failure).
  const results = await Promise.allSettled(filenames.map(deleteFile))
  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('[albums] could not delete file:', result.reason)
    }
  }
}
