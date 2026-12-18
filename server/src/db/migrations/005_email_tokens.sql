-- One-time links sent by email (Stage 5): email verification now,
-- password reset next. Both work the same way (random token in a link,
-- only its hash stored, expires, usable once), so they share one table
-- and a `purpose` column tells them apart.

CREATE TABLE email_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Only a hash of the token in the link is stored (NFR-6).
  token_hash TEXT NOT NULL UNIQUE,
  -- CASCADE: when a user is deleted, their pending links go with them.
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- The list of allowed values grows with new kinds of links.
  purpose    TEXT NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ -- NULL = not used yet
);

-- "All links of this user for this purpose" (to replace them on resend).
CREATE INDEX email_tokens_user_purpose_idx ON email_tokens (user_id, purpose);
