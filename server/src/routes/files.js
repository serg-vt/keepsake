import { Router } from 'express'
import { config } from '../config.js'
import { HttpError } from '../errors.js'
import * as mediaService from '../services/mediaService.js'

export const filesRouter = Router()

// GET /uploads/:filename: the uploaded file itself, for <img> and <video>.
//
// Until Stage 6, express.static served the whole uploads folder: any
// logged-in user who knew a file's URL could open it, even one from a
// PRIVATE album. Now every request is checked first (VIS-5):
//   1. Does the name look like one of OUR file names? (no → 404)
//   2. Is there a media row for it? (no → 404)
//   3. May this user see its album? (no → 404, as if it didn't exist)
//   4. Only then send the file.
// Checking the database on every image costs one or two small queries;
// that's the price of private files. (The thumbnails stage will revisit
// performance.)

// Our files are named "<uuid><ext>" by the upload middleware. Anything
// else, e.g. "../../.env", can't be ours, so it's rejected before it gets
// anywhere near the file system or the database.
const FILENAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$/

filesRouter.get('/:filename', async (req, res) => {
  const { filename } = req.params
  if (!FILENAME_PATTERN.test(filename)) throw new HttpError(404, 'File not found')

  const media = await mediaService.getMediaFile(filename, req.user) // 404 if not allowed

  // The type recorded at upload, so the browser gets image/jpeg, video/mp4…
  res.setHeader('Content-Type', media.mimeType)
  // Trust our Content-Type and don't "guess": guessing could turn an
  // innocent-looking file into executable HTML.
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // Caching. `private` = only the user's own browser may keep a copy, never
  // a shared cache (a company proxy, a CDN), which could hand one user's
  // private photo to another. `no-cache` = the browser may keep it but must
  // ask us every time before reusing it, so the permission check above
  // still runs: if the album turns private, other users lose access at
  // once. Asking is cheap: when the file hasn't changed we answer
  // "304 Not Modified" with no body, and the browser uses its copy.
  res.setHeader('Cache-Control', 'private, no-cache')

  // res.sendFile() streams the file from disk. It's the same code that
  // express.static uses, so we keep everything static gave us:
  //   - STREAMING: it opens fs.createReadStream() and pipes it into the
  //     response chunk by chunk, so a 2 GB video never sits in memory.
  //   - RANGE REQUESTS: to seek in a video, the browser asks for part of
  //     the file ("Range: bytes=1000000-"). sendFile answers
  //     "206 Partial Content" with just those bytes, using
  //     createReadStream(path, { start, end }) under the hood.
  //   - CONDITIONAL REQUESTS: it sends ETag / Last-Modified headers and
  //     answers 304 when the browser's copy is still current.
  //   - It sets Content-Length, and handles HEAD requests (headers only).
  // Writing all that by hand is a good exercise, but easy to get subtly
  // wrong (multiple ranges, invalid ranges → 416…), so we reuse the tested code.
  //
  // `root` + a relative name: sendFile refuses paths that try to climb
  // out of root with "..", a second line of defence after the pattern.
  // `cacheControl: false`: keep OUR Cache-Control header instead of its default.
  //
  // If the file is missing on disk (a row without a file), sendFile passes
  // a 404 error to next() → our error handler. If the browser cancels the
  // download halfway (it does that all the time when seeking in a video),
  // sendFile ignores it instead of reporting an error.
  res.sendFile(filename, { root: config.uploadsDir, cacheControl: false, dotfiles: 'deny' })
})
