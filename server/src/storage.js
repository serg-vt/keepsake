import { mkdir, readdir, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { config } from './config.js'
import { kindFromExtension } from './mediaTypes.js'

// Until we have a database (Stage 3), the uploads folder itself is our
// "database": every file in it is one media item, and the file name
// (without extension) is its id.

// Make sure the uploads folder exists. `recursive: true` means
// "create parent folders too, and don't fail if it already exists".
export async function ensureUploadsDir() {
  await mkdir(config.uploadsDir, { recursive: true })
}

// Turn a file on disk into the object our API returns.
async function toMediaItem(filename) {
  const ext = path.extname(filename) // 'abc.jpg' → '.jpg'
  const kind = kindFromExtension(ext)
  if (!kind) return null // ignore files we don't recognise (e.g. .DS_Store)

  // stat() returns file metadata: size, timestamps, etc.
  const info = await stat(path.join(config.uploadsDir, filename))

  return {
    id: path.basename(filename, ext), // 'abc.jpg' → 'abc'
    type: kind,
    filename,
    url: `/uploads/${filename}`,
    size: info.size,
    uploadedAt: info.mtime.toISOString(),
  }
}

export async function listMedia() {
  const entries = await readdir(config.uploadsDir, { withFileTypes: true })
  const files = entries.filter((entry) => entry.isFile()).map((entry) => entry.name)

  // stat() every file in parallel: Promise.all starts all the async calls
  // at once and waits until every one has finished.
  const items = await Promise.all(files.map(toMediaItem))

  return items
    .filter(Boolean) // drop the nulls (unrecognised files)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)) // newest first
}

export async function findMediaById(id) {
  // Fine for now; a database lookup will replace this in Stage 3.
  const items = await listMedia()
  return items.find((item) => item.id === id)
}

// Build the API object for a file multer just saved.
export function mediaFromUpload(file) {
  return toMediaItem(file.filename)
}

// Delete a media item's file from disk.
// Returns true if it was deleted, false if the file was already gone.
//
// Note: the item objects we return are plain data (they're also sent as
// JSON), so they have no methods like item.delete() — operations live
// here in the storage module instead.
export async function deleteMedia(item) {
  try {
    // unlink() is the Unix name for "delete a file".
    // We build the path from item.filename, which came from our own
    // directory listing — never from user input — so a malicious id like
    // '../../secret' can't make us delete files outside the uploads folder.
    await unlink(path.join(config.uploadsDir, item.filename))
    return true
  } catch (err) {
    // ENOENT = "Error NO ENTry": the file doesn't exist. This can happen if
    // two delete requests for the same item arrive at the same time — the
    // first one wins, the second finds nothing. Any other error (e.g.
    // permission denied, file locked on Windows) is a real problem, so we
    // re-throw it and let the error handler turn it into a 500.
    if (err.code === 'ENOENT') return false
    throw err
  }
}
