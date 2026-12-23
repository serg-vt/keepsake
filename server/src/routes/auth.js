import { Router } from 'express'
import { z } from 'zod'
import { clearSessionCookie, requireAuth, SESSION_COOKIE, setSessionCookie } from '../middleware/auth.js'
import {
  loginLimiter,
  passwordResetLimiter,
  registerLimiter,
  sendEmailLimiter,
  tokenCheckLimiter,
} from '../middleware/rateLimits.js'
import { validateBody } from '../middleware/validate.js'
import * as authService from '../services/authService.js'
import * as emailVerificationService from '../services/emailVerificationService.js'
import * as invitesService from '../services/invitesService.js'
import * as passwordResetService from '../services/passwordResetService.js'
import { displayNameField, emailField, passwordField, usernameField } from '../validation/userFields.js'

export const authRouter = Router()

// The current user as our API shows them to THEMSELVES. It includes the
// email, which must never appear in what OTHER users see (USR-3).
// Exported for routes/account.js, which answers with the same shape.
export function toMe(user) {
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
// Creates the account, uses up the invite and emails a verification link.
// Doesn't log in: the email must be verified first (AUTH-8).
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
// 403 with code EMAIL_NOT_VERIFIED: right password, but not verified yet.
authRouter.post('/login', loginLimiter, validateBody(loginBody), async (req, res) => {
  const { user, token, expiresAt } = await authService.login(req.body)
  setSessionCookie(res, token, expiresAt)
  res.json(toMe(user))
})

// POST /api/auth/verify-email — body: { token }
// Called by the page the verification link opens. 204 = verified,
// 410 = unknown, used or expired link.
//
// Why doesn't the link itself (a GET) verify the email? GET requests must
// not change anything: browsers prefetch links, and email security
// scanners open every link in an email to check it — they'd "click" it
// before the user does. The page makes this POST with JavaScript instead.
authRouter.post(
  '/verify-email',
  tokenCheckLimiter,
  validateBody(z.object({ token: z.string().min(1, 'Token is required') })),
  async (req, res) => {
    await emailVerificationService.verifyEmail(req.body.token)
    res.status(204).end()
  },
)

// POST /api/auth/verify-email/resend — body: { email }
// Always answers the same 202, whether or not the email belongs to an
// account, and whether or not it's already verified. Otherwise this form
// would tell anyone which emails have accounts ("user enumeration").
//
// The work runs IN THE BACKGROUND (no await before answering): sending an
// email takes a moment, so an answer that arrives faster for unknown emails
// would give the secret away through TIMING instead.
authRouter.post(
  '/verify-email/resend',
  sendEmailLimiter,
  validateBody(z.object({ email: z.string().trim().min(1, 'Email is required') })),
  (req, res) => {
    // A promise nobody awaits must still handle its errors: an unhandled
    // rejection would crash the whole Node process.
    emailVerificationService
      .resendVerificationEmail(req.body.email)
      .catch((err) => console.error(`[mail] could not resend the verification email: ${err.message}`))

    res.status(202).json({ message: "If this email belongs to an account that isn't verified yet, we've sent a new link." })
  },
)

// ---- Password reset (AUTH-9, AUTH-10) ----

const tokenBody = z.object({ token: z.string().min(1, 'Token is required') })

// POST /api/auth/password-reset/request — body: { email }
// "Forgot password". Same rules as resend above: always the same 202, and
// the work (including sending the email) runs in the background.
authRouter.post(
  '/password-reset/request',
  sendEmailLimiter,
  validateBody(z.object({ email: z.string().trim().min(1, 'Email is required') })),
  (req, res) => {
    passwordResetService
      .requestPasswordReset(req.body.email)
      .catch((err) => console.error(`[mail] could not send the password reset email: ${err.message}`))

    res.status(202).json({ message: "If this email belongs to an account, we've sent a link to reset the password." })
  },
)

// POST /api/auth/password-reset/check — body: { token }
// 200 if the link can still be used, 410 if not.
authRouter.post('/password-reset/check', tokenCheckLimiter, validateBody(tokenBody), async (req, res) => {
  res.json(await passwordResetService.checkResetToken(req.body.token))
})

// POST /api/auth/password-reset — body: { token, password }
// Sets the new password (same rules as registration) and ends ALL the
// user's sessions. 204 = done, 410 = link no longer valid.
authRouter.post(
  '/password-reset',
  passwordResetLimiter,
  validateBody(tokenBody.extend({ password: passwordField })),
  async (req, res) => {
    await passwordResetService.resetPassword(req.body.token, req.body.password)
    // If this browser was logged in, its session is gone too: drop the cookie.
    clearSessionCookie(res)
    res.status(204).end()
  },
)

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
