import { Router } from 'express'
import { validateUuidParam } from '../middleware/validate.js'
import * as mediaService from '../services/mediaService.js'

export const mediaRouter = Router()

// Media is listed and uploaded through its album (/api/albums/:albumId/media).
// These routes work on a single media item by its own id.

// Every route below with :id first checks it looks like a UUID.
mediaRouter.param('id', validateUuidParam)

// GET /api/media/:id — one media item.
// `:id` is a route parameter; its value is available as req.params.id.
// If it doesn't exist (or its album is private), the service throws
// HttpError(404) and Express hands it to the error handler.
mediaRouter.get('/:id', async (req, res) => {
  res.json(await mediaService.getMedia(req.params.id, req.user))
})

// DELETE /api/media/:id — remove an item from its album and delete its
// file. Only the album's owner may do this.
mediaRouter.delete('/:id', async (req, res) => {
  await mediaService.deleteMedia(req.params.id, req.user)

  // 204 No Content = "success, and there's nothing to send back".
  // A 204 must not have a body, so we use .end() instead of .json().
  res.status(204).end()
})
