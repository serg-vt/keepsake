import { Router } from 'express'
import { z } from 'zod'
import { HttpError } from '../errors.js'
import { uploadSingle } from '../middleware/upload.js'
import { validateBody, validateUuidParam } from '../middleware/validate.js'
import { VISIBILITIES } from '../permissions.js'
import * as albumsService from '../services/albumsService.js'
import * as mediaService from '../services/mediaService.js'

export const albumsRouter = Router()

// Every route below with :albumId first checks it looks like a UUID.
albumsRouter.param('albumId', validateUuidParam)

// What a valid album body looks like. zod checks AND cleans it:
// .trim() removes surrounding spaces, so "   " becomes "" and fails min(1).
const albumName = z.string().trim().min(1, 'Album name is required').max(100, 'Album name is too long (max 100)')

// Creating: just a name. Visibility always starts as 'private' (VIS-2).
const createAlbumBody = z.object({ name: albumName })

// Changing: any of the fields, but at least one. z.enum() accepts only
// the listed strings, so { "visibility": "secret" } is a 400.
// .refine() adds a custom rule on top of the per-field ones.
const updateAlbumBody = z
  .object({
    name: albumName.optional(),
    visibility: z.enum(VISIBILITIES).optional(),
  })
  .refine((body) => body.name !== undefined || body.visibility !== undefined, {
    message: 'Nothing to change: send "name" and/or "visibility"',
  })

// Routes stay thin: read the request, call a service, send the response.
// The rules live in the services; the SQL lives in the repositories.
//
// Every route passes req.user to the service, which checks what this
// user may do (permissions.js). Hence no permission middleware here: the
// service is the one place that knows the rules, whoever calls it.

// GET /api/albums — the albums this user may see (public + their own),
// with their media count, newest first.
albumsRouter.get('/', async (req, res) => {
  res.json({ items: await albumsService.listAlbums(req.user) })
})

// POST /api/albums — create an album owned by the logged-in user.
// Body: { "name": "Holidays" }. The owner comes from the SESSION (req.user),
// never from the request body — otherwise anyone could create albums in
// someone else's name.
albumsRouter.post('/', validateBody(createAlbumBody), async (req, res) => {
  const album = await albumsService.createAlbum(req.body, req.user)
  res.status(201).json(album)
})

// GET /api/albums/:albumId — one album (404 if it's someone else's private one).
albumsRouter.get('/:albumId', async (req, res) => {
  res.json(await albumsService.getVisibleAlbum(req.params.albumId, req.user))
})

// PATCH /api/albums/:albumId — rename and/or change visibility (owner only).
// Body: { "name": "Holidays" } or { "visibility": "public" } or both.
// PATCH = "change part of a resource" (PUT would mean "replace the whole thing").
albumsRouter.patch('/:albumId', validateBody(updateAlbumBody), async (req, res) => {
  res.json(await albumsService.updateAlbum(req.params.albumId, req.body, req.user))
})

// DELETE /api/albums/:albumId — delete the album, its media and their files (owner only).
albumsRouter.delete('/:albumId', async (req, res) => {
  await albumsService.deleteAlbum(req.params.albumId, req.user)
  res.status(204).end()
})

// GET /api/albums/:albumId/media — the album's media, in upload order.
albumsRouter.get('/:albumId/media', async (req, res) => {
  res.json({ items: await mediaService.listAlbumMedia(req.params.albumId, req.user) })
})

// Checks the user may upload into this album BEFORE multer starts saving
// the file — no point receiving a 500 MB video for an album that isn't
// there or isn't theirs. This is the one permission check that must be
// middleware: by the time the route runs, the upload has already happened.
// In Express 5 an async middleware that throws is handled like an async route.
async function requireEditableAlbum(req, res, next) {
  await albumsService.getEditableAlbum(req.params.albumId, req.user)
  next()
}

// POST /api/albums/:albumId/media — upload one file (form field "file")
// into the album. Media can only be uploaded into an album (MED-1).
albumsRouter.post('/:albumId/media', requireEditableAlbum, uploadSingle('file'), async (req, res) => {
  if (!req.file) {
    throw new HttpError(400, 'No file uploaded (expected form field "file")')
  }

  const media = await mediaService.addUploadedMedia(req.params.albumId, req.file)
  res.status(201).json(media)
})
