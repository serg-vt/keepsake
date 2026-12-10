import { mkdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import { config } from './config.js'

// File-system helpers for uploaded files. Since Stage 3 the database knows
// which media exist; this module only deals with the files themselves.

// Make sure the uploads folder exists. `recursive: true` means
// "create parent folders too, and don't fail if it already exists".
export async function ensureUploadsDir() {
  await mkdir(config.uploadsDir, { recursive: true })
}

// Delete one uploaded file. Returns true if deleted, false if it was
// already gone.
//
// `filename` must come from our database (which we generated ourselves),
// never from user input — so a value like '../../secret' can't reach here
// and make us delete files outside the uploads folder.
export async function deleteFile(filename) {
  try {
    // unlink() is the Unix name for "delete a file".
    await unlink(path.join(config.uploadsDir, filename))
    return true
  } catch (err) {
    // ENOENT = "Error NO ENTry": the file doesn't exist. Nothing to do.
    // Any other error (permission denied, file locked on Windows…) is a
    // real problem, so we re-throw it.
    if (err.code === 'ENOENT') return false
    throw err
  }
}
