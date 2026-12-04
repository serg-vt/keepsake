import { Router } from 'express'
import { HttpError } from '../errors.js'

export const mediaRouter = Router()

// Hard-coded placeholder data. In Stage 3 this is replaced by a database.
const media = [
  {
    id: '1',
    type: 'image',
    title: 'Sunset at the lake',
    createdAt: '2026-11-20T18:42:00.000Z',
  },
  {
    id: '2',
    type: 'video',
    title: 'Birthday party',
    createdAt: '2026-11-28T15:10:00.000Z',
  },
]

// Pretend data access is asynchronous, like a real database call would be.
async function findAll() {
  return media
}

async function findById(id) {
  return media.find((item) => item.id === id)
}

// GET /api/media — list all media items.
mediaRouter.get('/', async (req, res) => {
  const items = await findAll()
  res.json({ items })
})

// GET /api/media/:id — a single item.
// `:id` is a route parameter; its value is available as req.params.id.
mediaRouter.get('/:id', async (req, res) => {
  const item = await findById(req.params.id)

  if (!item) {
    // Throwing inside an async handler is fine in Express 5: the rejected
    // promise is caught and forwarded to the error handler automatically.
    throw new HttpError(404, `Media ${req.params.id} not found`)
  }

  res.json(item)
})
