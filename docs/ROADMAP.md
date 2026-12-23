# Roadmap

Keepsake is built in small stages. Each stage is one (or a few) commits, adds
one capability, and introduces a few new Node.js concepts. Finish a stage and
make sure it works before you move on to the next.

The roadmap says **when** things are built; [REQUIREMENTS.md](REQUIREMENTS.md)
says **what** must be built. Each stage lists the requirement IDs it delivers.

---

## Stage 0 — Boilerplate ✅

**Goal:** a React app and an Express API that run together locally and can talk to each other.

- npm workspaces monorepo (`client/`, `server/`)
- Express app with `GET /api/health`
- React page that calls the health endpoint
- Vite proxy `/api → :3000`

**Node concepts:** `package.json` & scripts, ES modules (`import`/`export`),
`process.env`, `node --watch`, `--env-file`.

---

## Stage 1 — Express fundamentals ✅

**Goal:** understand how a request flows through Express.

- Request-logging middleware written by hand
- 404 handler for unknown `/api/*` routes
- Central error-handling middleware returning consistent JSON errors
- A placeholder `GET /api/media` route returning hard-coded data
- Try it with curl / a REST client (e.g. the VS Code REST Client extension)

**Node concepts:** middleware chain, `req`/`res`/`next`, routers, HTTP status codes, async errors.

---

## Stage 2 — Uploading files ✅

**Goal:** upload a photo or video and store it on disk.

- `POST /api/media` with [`multer`](https://github.com/expressjs/multer) (multipart/form-data)
- Validate file type (allowlist) and size limit
- Save files to `server/uploads/` with unique names
- Serve them with `express.static`
- `DELETE /api/media/:id`
- Simple upload form in React

**Node concepts:** streams, `fs/promises`, `path`, MIME types, request size limits.

---

## Stage 3 — Database: albums & media ✅

**Delivers:** ALB-1 (name + count only), ALB-2 … ALB-5, MED-1, MED-2, not yet tied to users.

**Goal:** replace the "uploads folder as database" with a real database, and put media into albums.

- SQLite database (`node:sqlite` built-in), replaced by PostgreSQL in Stage 3.5
- Tables `albums` and `media` (media belongs to an album; keeps original file name)
- A small migration runner: numbered `.sql` files applied in order
- Endpoints: albums CRUD (`/api/albums`), upload into an album, list media of an album, delete media
- Main page lists albums with name + media count (empty albums too), newest first
- Request validation (e.g. `zod`)
- Code split into layers: routes → services → data access (repositories)
- React: `react-router` (pulled forward from Stage 4), album list page and album page

**Node concepts:** SQL & parameterised queries (SQL injection), migrations, transactions
(delete album + its files), layered architecture, validation.

---

## Stage 3.5 — Switch to PostgreSQL ✅

**Goal:** use the database we'll run in production, while the switch is still cheap.

- PostgreSQL 18 in Docker (`docker-compose.yml`); `npm run dev` starts it automatically
- `pg` driver with a connection pool; repositories and services become `async`
- Migration rewritten for PostgreSQL types (`UUID`, `TIMESTAMPTZ`, `BIGINT`) with database-generated ids and timestamps
- `RETURNING`, row locks (`SELECT … FOR UPDATE`) while deleting an album
- Non-UUID ids answer 404 (`router.param`); graceful shutdown closes the pool

**Node concepts:** async database access, connection pools, transactions on one connection,
PostgreSQL error codes, `SIGINT`/`SIGTERM` handling. **Tools:** Docker, Docker Compose, `psql`.

---

## Stage 4 — Accounts: invites, registration & login ✅

**Delivers:** AUTH-1 … AUTH-7, INV-1 … INV-5, ADM-1, USR-4, NFR-1, NFR-3 (login/registration), NFR-6 (invites),
and the owner's display name on the main page (ALB-1).

**Goal:** an admin invites people; invited people register and log in with email; nothing is visible without logging in.

Split into three parts:

### 4.1 — Users, sessions & login (backend) ✅

- Migration `002`: `users` (`email`, `username`, `display_name`, `password_hash`, `role`, `email_verified_at`)
  and `sessions`; case-insensitive unique indexes on `lower(email)` / `lower(username)`
- Password hashing with built-in `scrypt` (salted, timing-safe comparison); random session tokens
  with `node:crypto`, only their SHA-256 hash stored
- `npm run create-admin` command-line script (hidden password prompt)
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`; session cookie (`HttpOnly`, `SameSite=Lax`)
- `loadUser` middleware sets `req.user`; `requireAuth` / `requireAdmin` ready to use
- Rate limiting on failed logins; same response time for unknown email and wrong password

### 4.2 — Invites & registration (backend) ✅

- Migration: `invites` table (token hash, expiry, used by, revoked)
- Admin endpoints to create, list and revoke invite links (`requireAdmin`)
- Registration only with a valid invite token; validation per AUTH-7; rate limited

### 4.3 — Lock everything down & frontend ✅

- `requireAuth` in front of **every** route except the guest pages, including `/uploads` (AUTH-6)
- Migration: `albums.owner_id` (a real-world "change the schema" migration); owner's display name on the main page
- React: login, registration (from invite link) and admin invites pages; "who am I" state (`GET /api/auth/me`); logout

**Node concepts:** CLI scripts, cookies, sessions vs. JWT, password hashing vs. token hashing,
timing attacks, secure random tokens, auth middleware, rate limiting.

---

## Stage 5 — Emails: verification & password reset ✅

**Delivers:** AUTH-8 … AUTH-10, NFR-3 (reset/resend), NFR-5, NFR-6 (email tokens).

**Goal:** new users confirm their email; anyone can reset a forgotten password.

Split into two parts:

### 5.1 — Sending emails & email verification ✅

- Email sending with [`nodemailer`](https://nodemailer.com/) behind a small `mailer` module
- Development: emails caught by [Mailpit](https://mailpit.axllent.org/) (in `docker-compose.yml`, inbox at
  http://localhost:8025), or printed to the console with `SMTP_URL=` empty; production refuses to start without SMTP
- Migration `005`: `email_tokens` table shared by all one-time email links (`purpose` column)
- Verification flow: token on registration → link → account verified; no login before that (403 with a code);
  "send a new link" that doesn't reveal whether an email exists (same answer, work done in the background)
- React: "check your email" notice, "send a new link" button, `/verify-email` page

### 5.2 — Password reset ✅

- Password reset flow: request → email → set new password → log out all sessions (AUTH-10)
- Responses that don't reveal whether an email exists; the link is checked before the form is shown
- Using a reset link also confirms the email address; a "your password was changed" email afterwards
- React: "Forgot password?" link, `/forgot-password` and `/reset-password` pages

**Node concepts:** sending email, one-time token flows, expiry & time handling, avoiding user enumeration.

---

## Stage 6 — Ownership, visibility, settings & account deletion ✅

**Delivers:** ALB-6, VIS-1 … VIS-6, USR-1 … USR-3, USR-5, NFR-2.

**Goal:** users manage only their own albums; private albums stay private; users manage their account.

Split into two parts:

### 6.1 — Ownership, visibility & protected files ✅

- Permission rules in one module (`permissions.js`), used by every album, media and file route:
  only the owner can modify an album or its media (403 on someone else's public album)
- Migration `006`: album `visibility` (`public` / `private`, default `private`; existing albums became private)
- Album lists filter by visibility in SQL; someone else's private album → 404, as if it didn't exist
- **Protected file serving:** `express.static` for uploads replaced by a route that checks the album's visibility,
  then streams the file with `res.sendFile` (Range requests, ETag/304, `Cache-Control: private, no-cache`)
- React: Rename/Delete/Upload only for the owner (`canEdit` from the server), "Make public/private" button, "Private" badge

### 6.2 — Settings & account deletion ✅

- `/api/account` routes that always work on the logged-in user (no user id in the URL)
- Settings page: set/clear display name; username and email shown read-only (changing them: FUT-1, FUT-2)
- Checked that no API response leaks another user's email (only `/me` and registration return it, to its owner)
- Delete account with password confirmation (rate-limited): one transaction deletes the user, and
  `ON DELETE CASCADE` removes albums, media rows, sessions and email links; files are deleted after COMMIT
- The last admin can't delete their own account (the self-delete part of ADM-7)

**Node concepts:** authentication vs. authorisation, writing permission checks once and reusing them,
streaming files (`res.sendFile`, Range headers, conditional requests), cleaning up files + DB rows together.

---

## Stage 7 — Admin & moderation

**Delivers:** ADM-2 … ADM-7.

**Goal:** the admin can moderate any content and account.

- Role-based permission checks (extend the Stage 6 checks with "…or is admin")
- Album `hidden` flag: hide / un-hide; owner sees "hidden by admin"
- Admin can delete any album or media
- Disable / re-enable / delete user accounts (disabling ends their sessions; their albums are hidden)
- Guard: the last admin can't remove themselves
- Admin page: users list, albums list (incl. private and hidden)

**Node concepts:** role-based access control, designing permission rules that stay readable as they grow.

---

## Stage 8 — Gallery UI & album covers

**Delivers:** ALB-1 (covers), ALB-7 … ALB-9, polish of ALB-5, MED-4.

**Goal:** a pleasant frontend.

- Main page: album cards (cover, name, owner, media count, private/hidden badge); "NO MEDIA" placeholder for empty albums
- Default cover = oldest photo (an SQL subquery); `albums.cover_media_id` for a chosen cover; fallback when it's deleted
- Album page: grid, lightbox for photos with a "⋯" menu ("Set as cover", delete), `<video>` player
- Upload with progress bar, multi-file upload, delete buttons (owner only)
- Loading/empty/error states

**Node concepts:** (mostly React this stage), `ON DELETE SET NULL` foreign keys, pagination params on the API.

---

## Stage 9 — Thumbnails & media processing

**Goal:** make the gallery fast.

- Generate image thumbnails with [`sharp`](https://sharp.pixelplumbing.com/) (also used for covers)
- Extract a video poster frame with `ffmpeg` (child process)
- Verify real file type from file contents (not just the browser's MIME type)
- Read EXIF data (date taken) for sorting

**Node concepts:** `child_process`, background work, CPU-heavy work off the request path.

---

## Stage 10 — Quality

**Goal:** confidence to change things.

- API tests with `node:test` + `supertest` (especially auth & permission rules)
- Linting/formatting (ESLint + Prettier)
- Structured logging (`pino`)
- GitHub Actions CI running lint + tests

> Tip: tests for the auth and permission rules (Stages 4–7) are the most valuable tests in
> this app. Feel free to pull this stage earlier, e.g. right after Stage 4.

---

## Stage 11 — Getting ready to deploy

**Goal:** run it on the public internet.

- Express serves the built React app in production
- Security headers (`helmet`), secure cookies, HTTPS
- Real email provider (SMTP) with SPF/DKIM set up so emails don't land in spam
- Dockerfile for the app (the database already runs in Docker since Stage 3.5)
- Move storage to object storage (S3-compatible, e.g. Cloudflare R2) behind a small storage interface
- Managed PostgreSQL from the host, with automatic backups
- Pick a host (Fly.io, Render, Railway, a VPS…)

---

## After MVP

Stages 0–11 deliver the MVP. Features agreed for later are tracked in the
[Backlog in REQUIREMENTS.md](REQUIREMENTS.md#backlog-after-mvp) (`FUT-` IDs).
