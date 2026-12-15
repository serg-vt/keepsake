import { Router } from 'express'
import { z } from 'zod'
import { inviteCheckLimiter } from '../middleware/rateLimits.js'
import { validateBody } from '../middleware/validate.js'
import * as invitesService from '../services/invitesService.js'

export const invitesRouter = Router()

// POST /api/invites/check — body: { "invite": "<token from the link>" }
// 200 if the link can still be used, 410 if not (INV-4). The registration
// page calls this first, so it can show "invalid link" before the form.
//
// Why POST with a body and not GET /api/invites/<token>? URLs end up in
// logs (our requestLogger prints every URL!) — secrets shouldn't.
invitesRouter.post(
  '/check',
  inviteCheckLimiter,
  validateBody(z.object({ invite: z.string().min(1, 'Invite is required') })),
  async (req, res) => {
    res.json(await invitesService.checkInvite(req.body.invite))
  },
)
