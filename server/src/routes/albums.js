import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from '../errors.js'
import { uploadSingle } from '../middleware/upload.js'
import { validateBody, validateUuidParam } from '../middleware/validate.js'
import * as albumsService from '../services/albumsService.js'
import * as mediaService from '../services/mediaService.js'

export const albumsRouter = Router()

// Every route below with :albumId first checks it looks like a UUID.
albumsRouter.param('albumId', validateUuidParam)

// What a valid album body looks like. zod checks AND cleans it:
// .trim() removes surrounding spaces, so "   " becomes "" and fails min(1).
const albumBody = z.object({
  name: z.string().trim().min(1, 'Album name is required').max(100, 'Album name is too long (max 100)'),
})

// Routes stay thin: read the request, call a service, send the response.
// The rules live in the services; the SQL lives in the repositories.

// GET /api/albums — all albums with their media count, newest first.
albumsRouter.get('/', async (req, res) => {
  res.json({ items: await albumsService.listAlbums() })
})

// POST /api/albums — create an album owned by the logged-in user.
// Body: { "name": "Holidays" }. The owner comes from the SESSION (req.user),
// never from the request body — otherwise anyone could create albums in
// someone else's name.
albumsRouter.post('/', validateBody(albumBody), async (req, res) => {
  const album = await albumsService.createAlbum(req.body, req.user)
  res.status(201).json(album)
})

// GET /api/albums/:albumId — one album.
albumsRouter.get('/:albumId', async (req, res) => {
  res.json(await albumsService.getAlbum(req.params.albumId))
})

// PATCH /api/albums/:albumId — rename. PATCH = "change part of a resource"
// (PUT would mean "replace the whole thing").
albumsRouter.patch('/:albumId', validateBody(albumBody), async (req, res) => {
  res.json(await albumsService.renameAlbum(req.params.albumId, req.body))
})

// DELETE /api/albums/:albumId — delete the album, its media and their files.
albumsRouter.delete('/:albumId', async (req, res) => {
  await albumsService.deleteAlbum(req.params.albumId)
  res.status(204).end()
})

// GET /api/albums/:albumId/media — the album's media, in upload order.
albumsRouter.get('/:albumId/media', async (req, res) => {
  res.json({ items: await mediaService.listAlbumMedia(req.params.albumId) })
})

// Checks the album exists BEFORE multer starts saving the upload — no point
// receiving a 500 MB video for an album that isn't there. In Express 5 an
// async middleware that throws is handled just like an async route.
async function requireAlbum(req, res, next) {
  await albumsService.getAlbum(req.params.albumId)
  next()
}

// POST /api/albums/:albumId/media — upload one file (form field "file")
// into the album. Media can only be uploaded into an album (MED-1).
albumsRouter.post('/:albumId/media', requireAlbum, uploadSingle('file'), async (req, res) => {
  if (!req.file) {
    throw new HttpError(400, 'No file uploaded (expected form field "file")')
  }

  const media = await mediaService.addUploadedMedia(req.params.albumId, req.file)
  res.status(201).json(media)
})
