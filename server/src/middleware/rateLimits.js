import { rateLimit } from 'express-rate-limit'
import { HttpError } from '../errors.js'

// Rate limits for endpoints that attackers like to hammer (NFR-3).
// Each limiter counts requests per IP address within a time window.
//
// (When deployed behind a proxy/load balancer, Express must be told to
// trust it — app.set('trust proxy', …) — or every visitor shares the
// proxy's IP. That's for Stage 11.)

function limiter({ windowMinutes, limit, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8', // tells clients when they may try again (RateLimit headers)
    legacyHeaders: false,
    handler: (req, res, next) => next(new HttpError(429, message)),
  })
}

// Password guessing: 10 FAILED logins per 15 minutes. Successful ones don't count.
export const loginLimiter = limiter({
  windowMinutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Try again in a few minutes.',
})

// Registration: every attempt counts (each one costs a slow password hash).
export const registerLimiter = limiter({
  windowMinutes: 60,
  limit: 10,
  message: 'Too many registration attempts. Try again later.',
})

// Checking tokens from links (invites, email verification): guessing a
// 256-bit token is hopeless anyway, but there's no reason to let anyone try
// thousands.
export const tokenCheckLimiter = limiter({
  windowMinutes: 15,
  limit: 30,
  message: 'Too many requests. Try again in a few minutes.',
})

// Requests that may send an email ("send a new verification link",
// "forgot password"). Kept low, so nobody can flood someone's inbox through
// us. One shared counter for both: they're the same kind of request.
export const sendEmailLimiter = limiter({
  windowMinutes: 15,
  limit: 5,
  message: 'Too many emails requested. Try again in a few minutes.',
})

// "Confirm with your password" for logged-in users (deleting the account).
// Someone who stole a session cookie mustn't be able to guess the
// password through this form, so FAILED attempts are limited like logins.
export const passwordConfirmLimiter = limiter({
  windowMinutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many attempts. Try again in a few minutes.',
})

// Setting a new password with a reset link: each attempt costs a slow
// password hash.
export const passwordResetLimiter = limiter({
  windowMinutes: 15,
  limit: 10,
  message: 'Too many attempts. Try again in a few minutes.',
})
