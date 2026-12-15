import cookieParser from 'cookie-parser'
import express from 'express'
import { config } from './config.js'
import { loadUser } from './middleware/auth.js'
import { requestLogger } from './middleware/requestLogger.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'
import { adminRouter } from './routes/admin.js'
import { albumsRouter } from './routes/albums.js'
import { authRouter } from './routes/auth.js'
import { invitesRouter } from './routes/invites.js'
import { healthRouter } from './routes/health.js'
import { mediaRouter } from './routes/media.js'

// Builds and returns the Express application without starting it.
// Keeping this separate from index.js makes the app easy to test later.
//
// ORDER MATTERS: Express runs app.use() entries top to bottom.
//   1. middleware that should see every request (logging, body parsing)
//   2. routes
//   3. 404 handler  — only reached if no route responded
//   4. error handler — only reached when something called next(err) / threw
export function createApp() {
  const app = express()

  // 1. Global middleware
  app.use(requestLogger)
  app.use(express.json()) // parses JSON bodies into req.body
  app.use(cookieParser()) // parses the Cookie header into req.cookies
  app.use(loadUser) // sets req.user from the session cookie (or null)

  // 2. Routes — all API routes live under /api
  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/invites', invitesRouter)
  app.use('/api/admin', adminRouter)
  app.use('/api/albums', albumsRouter)
  app.use('/api/media', mediaRouter)

  // Serve the uploaded files themselves, e.g. GET /uploads/<id>.jpg.
  // express.static streams files from disk, sets Content-Type, handles
  // caching headers and Range requests (so you can seek in videos).
  app.use(
    '/uploads',
    express.static(config.uploadsDir, {
      index: false, // never serve a directory listing / index.html
      setHeaders(res) {
        // Tell browsers to trust our Content-Type and not "guess" — guessing
        // could turn an innocent-looking file into executable HTML.
        res.setHeader('X-Content-Type-Options', 'nosniff')
      },
    }),
  )

  // 3. Nothing matched → 404
  app.use(notFound)

  // 4. Turn any error into a JSON response
  app.use(errorHandler)

  return app
}
