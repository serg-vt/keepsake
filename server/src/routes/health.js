import { Router } from 'express'

export const healthRouter = Router()

// GET /api/health — a simple "is the server alive?" endpoint.
healthRouter.get('/', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  })
})
