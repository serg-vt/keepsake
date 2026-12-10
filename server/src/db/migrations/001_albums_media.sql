-- Albums work like folders: every media file belongs to exactly one album.
-- (Owners/users are added in a later migration, Stage 4.)

CREATE TABLE albums (
  id         TEXT PRIMARY KEY,           -- random UUID (not guessable, unlike 1, 2, 3…)
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL               -- ISO 8601 timestamp, e.g. 2026-12-10T09:30:00.000Z
);

CREATE TABLE media (
  id            TEXT PRIMARY KEY,
  -- REFERENCES = foreign key: album_id must be the id of an existing album.
  -- ON DELETE CASCADE: deleting an album automatically deletes its media rows.
  album_id      TEXT NOT NULL REFERENCES albums (id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('image', 'video')),
  filename      TEXT NOT NULL UNIQUE,    -- the file's name on disk: <uuid>.<ext>
  original_name TEXT NOT NULL,           -- the name it had on the uploader's computer
  mime_type     TEXT NOT NULL,
  size          INTEGER NOT NULL,        -- bytes
  created_at    TEXT NOT NULL
);

-- An index makes "all media of album X, in upload order" fast,
-- like the index at the back of a book. Also speeds up counting per album.
CREATE INDEX media_album_created_idx ON media (album_id, created_at);
