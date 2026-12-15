import { Router } from 'express'
import { z } from 'zod'
import { clearSessionCookie, requireAuth, SESSION_COOKIE, setSessionCookie } from '../middleware/auth.js'
import { loginLimiter, registerLimiter } from '../middleware/rateLimits.js'
import { validateBody } from '../middleware/validate.js'
import * as authService from '../services/authService.js'
import * as invitesService from '../services/invitesService.js'
import { displayNameField, emailField, passwordField, usernameField } from '../validation/userFields.js'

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

// Registration (AUTH-1, AUTH-7): the same field rules as create-admin.
const registerBody = z.object({
  invite: z.string().min(1, 'Invite is required'),
  email: emailField,
  username: usernameField,
  displayName: displayNameField,
  password: passwordField,
})

// POST /api/auth/register — body: { invite, email, username, displayName?, password }
// Creates the account and uses up the invite. Doesn't log in: from Stage 5
// the email must be verified first (AUTH-8), so the app sends people to the
// login page.
authRouter.post('/register', registerLimiter, validateBody(registerBody), async (req, res) => {
  const user = await invitesService.registerWithInvite(req.body)
  res.status(201).json(toMe(user))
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
