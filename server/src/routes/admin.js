import { Router } from 'express'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { validateUuidParam } from '../middleware/validate.js'
import * as invitesService from '../services/invitesService.js'

export const adminRouter = Router()

// router.use() with no path runs for EVERY route in this router — so the
// admin check is written once and can't be forgotten on a new route.
// 401 if not logged in, 403 if logged in but not an admin.
adminRouter.use(requireAuth, requireAdmin)

adminRouter.param('inviteId', validateUuidParam)

// POST /api/admin/invites — create an invite link (INV-1).
// The response contains `url`: copy it now, it can't be shown again.
adminRouter.post('/invites', async (req, res) => {
  const invite = await invitesService.createInvite(req.user)
  res.status(201).json(invite)
})

// GET /api/admin/invites — all invites, newest first (INV-3).
adminRouter.get('/invites', async (req, res) => {
  res.json({ items: await invitesService.listInvites() })
})

// POST /api/admin/invites/:inviteId/revoke — revoke an unused invite (INV-3).
// Not DELETE: the invite isn't removed, it stays in the list as "revoked".
// An action that doesn't fit create/read/update/delete is often modelled as
// POST to a sub-path named after the action.
adminRouter.post('/invites/:inviteId/revoke', async (req, res) => {
  res.json(await invitesService.revokeInvite(req.params.inviteId))
})
