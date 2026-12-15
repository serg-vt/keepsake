import { z } from 'zod'

// Validation rules for user fields (AUTH-7), shared by the create-admin
// script now and the registration form in Stage 4.2 — one definition, so
// the rules can't drift apart.

// Emails are compared case-insensitively, so we store them lower-case.
export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address').max(254, 'Email is too long'))

export const usernameField = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(32, 'Username must be at most 32 characters')
  .regex(/^[A-Za-z0-9._-]+$/, 'Username may contain only letters, digits, ".", "_" and "-"')

// Optional: empty or missing becomes null, which means "show the username".
export const displayNameField = z
  .string()
  .trim()
  .max(32, 'Display name must be at most 32 characters')
  .nullish()
  .transform((value) => value || null)

// No trim: spaces are allowed in passwords. The maximum stops someone from
// making us hash megabytes of text.
export const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(256, 'Password must be at most 256 characters')
