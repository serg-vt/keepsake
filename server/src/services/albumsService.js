import { randomUUID } from 'node:crypto'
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

export function listAlbums() {
  return albumsRepo.listAlbums()
}

export function getAlbum(id) {
  const album = albumsRepo.findAlbumById(id)
  if (!album) throw new HttpError(404, `Album ${id} not found`)
  return album
}

export function createAlbum({ name }) {
  const id = randomUUID()
  albumsRepo.insertAlbum({ id, name, createdAt: new Date().toISOString() })
  return getAlbum(id)
}

export function renameAlbum(id, { name }) {
  const changes = albumsRepo.updateAlbumName(id, name)
  if (changes === 0) throw new HttpError(404, `Album ${id} not found`)
  return getAlbum(id)
}

export async function deleteAlbum(id) {
  // 1. Database first, inside a transaction: read the file names and delete
  //    the rows as ONE unit, so a file uploaded in between can't be missed.
  const filenames = transaction(() => {
    const names = mediaRepo.listFilenamesByAlbum(id)
    const changes = albumsRepo.deleteAlbum(id) // media rows go via CASCADE
    if (changes === 0) throw new HttpError(404, `Album ${id} not found`)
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
