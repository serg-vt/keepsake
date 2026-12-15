import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { HttpError } from '../errors.js'
import { clearSessionCookie, requireAuth, SESSION_COOKIE, setSessionCookie } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import * as authService from '../services/authService.js'

export const authRouter = Router()

// The current user as our API shows them to THEMSELVES. It includes the
// email, which must never appear in what OTHER users see (USR-3).
function toMe(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  }
}

// Slow down password guessing (NFR-3): at most 10 FAILED logins per
// 15 minutes from one IP address. Successful logins don't count.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8', // tells clients when they may try again (RateLimit headers)
  legacyHeaders: false,
  handler: (req, res, next) => next(new HttpError(429, 'Too many login attempts. Try again in a few minutes.')),
})

// For login we only check the shape. Email FORMAT rules don't matter here:
// a malformed email simply won't match any account.
const loginBody = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
})

// POST /api/auth/login — body: { email, password }
// On success: sets the session cookie and returns the user.
authRouter.post('/login', loginLimiter, validateBody(loginBody), async (req, res) => {
  const { user, token, expiresAt } = await authService.login(req.body)
  setSessionCookie(res, token, expiresAt)
  res.json(toMe(user))
})

// POST /api/auth/logout — ends the current session (if any).
// POST, not GET: anything that changes state must not be a GET, or a simple
// <img src="/api/auth/logout"> on another site could log you out.
authRouter.post('/logout', async (req, res) => {
  const token = req.cookies[SESSION_COOKIE]
  if (token) await authService.logout(token)
  clearSessionCookie(res)
  res.status(204).end()
})

// GET /api/auth/me — who am I? 401 if not logged in.
// The React app calls this on start to know whether to show the login page.
authRouter.get('/me', requireAuth, (req, res) => {
  res.json(toMe(req.user))
})
