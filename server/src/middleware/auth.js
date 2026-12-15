import { config } from '../config.js'
import { HttpError } from '../errors.js'
import * as authService from '../services/authService.js'

export const SESSION_COOKIE = 'keepsake_session'

// Cookie settings — each one is a security feature:
const cookieOptions = {
  // JavaScript in the page can't read the cookie (document.cookie), so even
  // if an attacker managed to inject a script (XSS), they couldn't steal it.
  httpOnly: true,
  // The browser won't attach the cookie to POST/PATCH/DELETE requests that
  // come from OTHER websites. That blocks CSRF: a malicious page making your
  // browser silently delete your albums.
  sameSite: 'lax',
  // Only send over HTTPS. Off in development, because localhost uses http.
  secure: config.nodeEnv === 'production',
  path: '/',
}

export function setSessionCookie(res, token, expiresAt) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt })
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions)
}

// Runs on EVERY request (registered in app.js): if the request carries a
// valid session cookie, put the logged-in user on req.user. Otherwise
// req.user stays null. It never rejects a request — that's requireAuth's job.
export async function loadUser(req, res, next) {
  const token = req.cookies[SESSION_COOKIE]
  req.user = token ? ((await authService.getUserBySessionToken(token)) ?? null) : null
  next()
}

// Put in front of routes that need a logged-in user.
// 401 Unauthorized = "you're not logged in" (despite the confusing name).
export function requireAuth(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Not logged in'))
  next()
}

// Put in front of admin-only routes (after requireAuth).
// 403 Forbidden = "we know who you are, and you're not allowed".
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Admins only'))
  next()
}
