-- Every album gets an owner (Stage 4.3).
--
-- The classic problem with adding a REQUIRED column to a table that may
-- already have rows: those rows have no value for it. So we do it in steps:
--   1. add the column as NULLABLE,
--   2. fill it in for existing rows,
--   3. only then make it NOT NULL.
-- All of this runs in one transaction (see migrate.js): if any step fails,
-- nothing changes.

-- 1. ON DELETE CASCADE: deleting a user deletes their albums (USR-5);
--    their media rows follow via media's own CASCADE.
ALTER TABLE albums ADD COLUMN owner_id UUID REFERENCES users (id) ON DELETE CASCADE;

-- 2. Albums created before users existed (Stage 3) go to the oldest admin,
--    or, if there's no admin, to the oldest user.
UPDATE albums
SET owner_id = (
  SELECT id FROM users
  ORDER BY (role = 'admin') DESC, created_at
  LIMIT 1
)
WHERE owner_id IS NULL;

-- If there are no users at all, those albums can't get an owner. This only
-- happens with leftover development data, so they're removed (their media
-- rows go too; any files on disk become orphans).
DELETE FROM albums WHERE owner_id IS NULL;

-- 3. From now on, every album must have an owner.
ALTER TABLE albums ALTER COLUMN owner_id SET NOT NULL;

-- Foreign keys aren't indexed automatically in PostgreSQL. This one will
-- be used for "albums of user X" (e.g. deleting an account).
CREATE INDEX albums_owner_id_idx ON albums (owner_id);
