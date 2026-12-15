-- Users and login sessions (Stage 4.1).

CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT NOT NULL,       -- private; used to log in (stored lower-case)
  username          TEXT NOT NULL,       -- public, unique account name, e.g. anna_k
  display_name      TEXT,                -- optional; NULL means "show the username" (USR-4)
  password_hash     TEXT NOT NULL,       -- NEVER the password itself (NFR-1)
  role              TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  email_verified_at TIMESTAMPTZ,         -- NULL = not verified yet (checked from Stage 5)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Unique, case-insensitive (AUTH-2): the index is built on lower(…), so
-- "Anna_K" and "anna_k" collide even though we store the username as typed.
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));
CREATE UNIQUE INDEX users_username_unique ON users (lower(username));

-- One row per logged-in browser.
--
-- The browser holds a long random session TOKEN in a cookie. We store only
-- a SHA-256 hash of it: if someone steals a copy of the database, they
-- can't turn the hashes back into tokens to log in as our users.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  -- Deleting a user logs them out everywhere.
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- "Log this user out everywhere" (password reset, AUTH-10) looks sessions up by user.
CREATE INDEX sessions_user_id_idx ON sessions (user_id);
