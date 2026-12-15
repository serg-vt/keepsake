import { transaction } from '../db/index.js'
import { HttpError } from '../errors.js'
import * as albumsRepo from '../repositories/albumsRepository.js'
import * as mediaRepo from '../repositories/mediaRepository.js'
import { deleteFile } from '../storage.js'

// Services hold the application's rules ("an album must exist",
// "deleting an album deletes its files"). They sit between routes and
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

export function listAlbums() {
  return albumsRepo.listAlbums()
}

export async function getAlbum(id) {
  const album = await albumsRepo.findAlbumById(id)
  if (!album) throw new HttpError(404, `Album ${id} not found`)
  return album
}

// The logged-in user who creates an album becomes its owner.
export async function createAlbum({ name }, owner) {
  const id = await albumsRepo.insertAlbum({ name, ownerId: owner.id })
  return getAlbum(id)
}

export async function renameAlbum(id, { name }) {
  const changes = await albumsRepo.updateAlbumName(id, name)
  if (changes === 0) throw new HttpError(404, `Album ${id} not found`)
  return getAlbum(id)
}

export async function deleteAlbum(id) {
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
