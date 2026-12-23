import { Router } from 'express'
import { z } from 'zod'
import { clearSessionCookie } from '../middleware/auth.js'
import { passwordConfirmLimiter } from '../middleware/rateLimits.js'
import { validateBody } from '../middleware/validate.js'
import * as accountService from '../services/accountService.js'
import { displayNameField } from '../validation/userFields.js'
import { toMe } from './auth.js'

// The logged-in user's OWN account (behind requireAuth, see app.js).
// The URLs contain no user id: the account is always req.user, taken from
// the session. With /api/users/:id/… we'd have to check "is this id
// yours?" on every route, and forgetting it once would let anyone change
// anyone's account.
export const accountRouter = Router()

// The same display-name rule as registration (AUTH-7): trimmed, at most
// 32 characters, and "" becomes null, which clears it.
// Here the key is REQUIRED (a string or null): an empty body {} is a 400,
// rather than silently clearing the name. .pipe() runs the first schema,
// then hands its result to the second.
const profileBody = z.object({
  displayName: z.string({ error: 'Display name must be text or null' }).nullable().pipe(displayNameField),
})

// PATCH /api/account — change settings. Body: { "displayName": "Anna" },
// or { "displayName": null } / "" to clear it (the username is shown instead).
accountRouter.patch(
  '/',
  validateBody(profileBody),
  async (req, res) => {
    const user = await accountService.updateProfile(req.user, req.body)
    res.json(toMe(user))
  },
)

const deleteBody = z.object({ password: z.string().min(1, 'Enter your password') })

// POST /api/account/delete — delete the account and everything in it
// (USR-5). Body: { "password": "…" }.
// Why POST and not DELETE /api/account? It needs a body (the password),
// and a body on a DELETE request is allowed but unusual: some proxies and
// tools drop it. As with invite revoking, an action gets a POST.
accountRouter.post('/delete', passwordConfirmLimiter, validateBody(deleteBody), async (req, res) => {
  await accountService.deleteAccount(req.user, req.body.password)
  // The session row is gone (CASCADE); remove the now-useless cookie too.
  clearSessionCookie(res)
  res.status(204).end()
})
