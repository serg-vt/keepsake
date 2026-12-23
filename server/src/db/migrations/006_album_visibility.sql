-- Album visibility (Stage 6.1, VIS-1 … VIS-4).
--   public  = every logged-in user can see the album
--   private = only its owner can see it (admins too, from Stage 7)
--
-- DEFAULT 'private' does two jobs:
--   - new albums are private unless the owner changes it (VIS-2);
--   - albums that already exist get 'private' too, so nothing that was
--     uploaded before this stage suddenly becomes visible to others.
-- Because of the DEFAULT, adding a NOT NULL column is safe in one step:
-- existing rows get the default value instead of NULL.
--
-- CHECK works like an enum: the database itself refuses any other value,
-- even if a bug in our code tried to save one.
ALTER TABLE albums
  ADD COLUMN visibility TEXT NOT NULL DEFAULT 'private'
  CHECK (visibility IN ('public', 'private'));
