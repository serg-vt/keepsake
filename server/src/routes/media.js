import { Router } from 'express'
import { HttpError } from '../errors.js'
import { uploadSingle } from '../middleware/upload.js'
import { deleteMedia, findMediaById, listMedia, mediaFromUpload } from '../storage.js'

export const mediaRouter = Router()

// GET /api/media — list all uploaded media, newest first.
mediaRouter.get('/', async (req, res) => {
  const items = await listMedia()
  res.json({ items })
})

// GET /api/media/:id — a single item.
// `:id` is a route parameter; its value is available as req.params.id.
mediaRouter.get('/:id', async (req, res) => {
  const item = await findMediaById(req.params.id)

  if (!item) {
    // Throwing inside an async handler is fine in Express 5: the rejected
    // promise is caught and forwarded to the error handler automatically.
    throw new HttpError(404, `Media ${req.params.id} not found`)
  }

  res.json(item)
})

// POST /api/media — upload one file, sent as multipart/form-data in a
// field named "file".
//
// A route can take several handlers: Express runs them in order, just like
// app.use() middleware. uploadSingle('file') saves the file and puts its
// details on req.file; then our handler runs.
mediaRouter.post('/', uploadSingle('file'), async (req, res) => {
  if (!req.file) {
    throw new HttpError(400, 'No file uploaded (expected form field "file")')
  }

  const item = await mediaFromUpload(req.file)

  // 201 Created is the correct status for "a new resource was made".
  res.status(201).json(item)
})

// DELETE /api/media/:id — remove an item and its file from disk.
mediaRouter.delete('/:id', async (req, res) => {
  const item = await findMediaById(req.params.id)

  // Look the item up first: deleting something that doesn't exist is a 404,
  // the same as fetching it.
  if (!item) {
    throw new HttpError(404, `Media ${req.params.id} not found`)
  }

  const deleted = await deleteMedia(item)

  // The file could vanish between findMediaById() and deleteMedia() if
  // another request deleted it first — report that as a 404 too.
  if (!deleted) {
    throw new HttpError(404, `Media ${req.params.id} not found`)
  }

  // 204 No Content = "success, and there's nothing to send back".
  // A 204 must not have a body, so we use .end() instead of .json().
  res.status(204).end()
})
