import express from 'express'
import { healthRouter } from './routes/health.js'

// Builds and returns the Express application without starting it.
// Keeping this separate from index.js makes the app easy to test later.
export function createApp() {
  const app = express()

  // Parse JSON request bodies (req.body) for incoming API calls.
  app.use(express.json())

  // All API routes live under /api.
  app.use('/api/health', healthRouter)

  return app
}
