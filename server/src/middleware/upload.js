import { randomUUID } from 'node:crypto'
import multer from 'multer'
import { config } from '../config.js'
import { HttpError } from '../errors.js'
import { ALLOWED_TYPES } from '../mediaTypes.js'

// File uploads from a browser arrive as "multipart/form-data" — a format
// express.json() can't read. Multer parses it.
//
// With diskStorage, multer STREAMS the incoming bytes straight to a file:
// the upload is written chunk by chunk as it arrives, so even a 2 GB video
// never has to fit in memory. (That's the main reason Node uses streams.)
const storage = multer.diskStorage({
  destination: config.uploadsDir,

  // Never trust the client's file name: it may contain '../' or clash
  // with an existing file. Generate our own unique name instead and pick
  // the extension from our allowlist.
  filename(req, file, cb) {
    const { ext } = ALLOWED_TYPES[file.mimetype]
    cb(null, `${randomUUID()}${ext}`)
  },
})

// Runs BEFORE the file is saved. cb(null, true) = accept, cb(err) = reject.
function fileFilter(req, file, cb) {
  if (ALLOWED_TYPES[file.mimetype]) {
    cb(null, true)
  } else {
    cb(new HttpError(415, `Unsupported file type: ${file.mimetype}`))
  }
}

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxUploadMb * 1024 * 1024, // bytes
    files: 1,
  },
})

// Middleware that accepts ONE file from the form field `fieldName`.
//
// We wrap multer's middleware so we can translate its errors (MulterError,
// which has no HTTP status) into our HttpError with a proper status code.
// This "wrap a middleware and intercept its next(err)" trick is common.
export function uploadSingle(fieldName) {
  const handler = multerUpload.single(fieldName)

  return (req, res, next) => {
    handler(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new HttpError(413, `File too large (max ${config.maxUploadMb} MB)`))
        }
        return next(new HttpError(400, err.message))
      }
      next(err) // our HttpError from fileFilter, or undefined on success
    })
  }
}
