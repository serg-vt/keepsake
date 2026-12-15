-- Invite links (Stage 4.2). Registration is invite-only: an admin creates
-- a link, sends it to someone, and that person can register ONCE with it.

CREATE TABLE invites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Only a hash of the token in the link is stored (NFR-6), like sessions.
  token_hash TEXT NOT NULL UNIQUE,
  -- ON DELETE SET NULL: if the admin's account is deleted, keep the invite
  -- (history) but forget who created it. (CASCADE would delete the invite.)
  created_by UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  -- "State" columns: NULL = hasn't happened. A timestamp records both THAT
  -- and WHEN it happened, which a true/false column couldn't.
  used_at    TIMESTAMPTZ,
  used_by    UUID REFERENCES users (id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ
);
