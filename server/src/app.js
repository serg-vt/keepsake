import cookieParser from 'cookie-parser'
import express from 'express'
import { loadUser, requireAuth } from './middleware/auth.js'
import { requestLogger } from './middleware/requestLogger.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'
import { accountRouter } from './routes/account.js'
import { adminRouter } from './routes/admin.js'
import { albumsRouter } from './routes/albums.js'
import { authRouter } from './routes/auth.js'
import { filesRouter } from './routes/files.js'
import { invitesRouter } from './routes/invites.js'
import { healthRouter } from './routes/health.js'
import { mediaRouter } from './routes/media.js'

// Builds and returns the Express application without starting it.
// Keeping this separate from index.js makes the app easy to test later.
//
// ORDER MATTERS: Express runs app.use() entries top to bottom.
//   1. middleware that should see every request (logging, body parsing, user)
//   2. routes: public ones first, then requireAuth, then protected ones
//   3. 404 handler  — only reached if no route responded
//   4. error handler — only reached when something called next(err) / threw
export function createApp() {
  const app = express()

  // 1. Global middleware
  app.use(requestLogger)
  app.use(express.json()) // parses JSON bodies into req.body
  app.use(cookieParser()) // parses the Cookie header into req.cookies
  app.use(loadUser) // sets req.user from the session cookie (or null)

  // 2a. PUBLIC routes — reachable without logging in (guest pages need them).
  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter) // login, register, logout, me
  app.use('/api/invites', invitesRouter) // check an invite link

  // ---- Everything below requires login (AUTH-6). ----
  // Because Express runs middleware in order, this ONE line protects every
  // route registered after it — including routes added in the future, so
  // nobody can forget the check on a new endpoint. Guests get 401.
  app.use(['/api', '/uploads'], requireAuth)

  // 2b. PROTECTED routes
  app.use('/api/account', accountRouter) // the logged-in user's own account
  app.use('/api/admin', adminRouter) // additionally admin-only (inside the router)
  app.use('/api/albums', albumsRouter)
  app.use('/api/media', mediaRouter)

  // The uploaded files themselves, e.g. GET /uploads/<id>.jpg. Each request
  // checks that this user may see the file's album (see routes/files.js).
  // <img> and <video> tags on our own pages send the session cookie
  // automatically, so they keep working.
  app.use('/uploads', filesRouter)

  // 3. Nothing matched → 404
  app.use(notFound)

  // 4. Turn any error into a JSON response
  app.use(errorHandler)

  return app
}
