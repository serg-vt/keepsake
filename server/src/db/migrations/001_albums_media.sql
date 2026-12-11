-- Albums work like folders: every media file belongs to exactly one album.
-- (Owners/users are added in a later migration, Stage 4.)

CREATE TABLE albums (
  -- UUID is a real type in PostgreSQL. gen_random_uuid() lets the DATABASE
  -- generate a random id (not guessable, unlike 1, 2, 3…).
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  -- TIMESTAMPTZ = timestamp with time zone, stored as UTC. now() = current time.
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE media (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- REFERENCES = foreign key: album_id must be the id of an existing album.
  -- ON DELETE CASCADE: deleting an album automatically deletes its media rows.
  album_id      UUID NOT NULL REFERENCES albums (id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('image', 'video')),
  filename      TEXT NOT NULL UNIQUE,    -- the file's name on disk: <uuid>.<ext>
  original_name TEXT NOT NULL,           -- the name it had on the uploader's computer
  mime_type     TEXT NOT NULL,
  size          BIGINT NOT NULL,         -- bytes; BIGINT because INTEGER stops at ~2 GB
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- An index makes "all media of album X, in upload order" fast,
-- like the index at the back of a book. Also speeds up counting per album.
CREATE INDEX media_album_created_idx ON media (album_id, created_at);
