# Roadmap

Keepsake is built in small stages. Each stage is one (or a few) commits, adds
one capability, and introduces a few new Node.js concepts. Finish a stage and
make sure it works before you move on to the next.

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
- Validate file type (image/*, video/*) and size limit
- Save files to `server/uploads/` with unique names
- Serve them with `express.static`
- Simple upload form in React

**Node concepts:** streams, `fs/promises`, `path`, MIME types, request size limits.

---

## Stage 3 — Persisting metadata (database)

**Goal:** remember what was uploaded: title, type, size, date.

- SQLite database (`node:sqlite` built-in, or `better-sqlite3`)
- Schema + simple migration script
- Endpoints: list (`GET /api/media`), get one, update title, delete (also removes the file)
- Basic input validation (e.g. `zod`)

**Node concepts:** working with a DB, separation into routes → services → data layer, validation.

---

## Stage 4 — Gallery UI

**Goal:** a usable frontend.

- Grid of media items from the API
- Detail/lightbox view for photos, `<video>` player for videos
- Upload with progress indicator, delete button
- Client-side routing (`react-router`)

**Node concepts:** (mostly React this stage) — consuming your own API, pagination params.

---

## Stage 5 — Thumbnails & video streaming

**Goal:** make the gallery fast.

- Generate image thumbnails with [`sharp`](https://sharp.pixelplumbing.com/)
- Extract a video poster frame with `ffmpeg` (child process)
- Stream videos with HTTP Range requests (seeking works)
- Read EXIF data (date taken) for sorting

**Node concepts:** `child_process`, background work, streams & `pipe`, HTTP range headers.

---

## Stage 6 — Accounts & sharing

**Goal:** only you can upload/delete; others can view.

- Admin login (password hashing with `argon2`/`bcrypt`)
- Sessions or JWT cookies; auth middleware protecting write routes
- Albums and public/private visibility, shareable links

**Node concepts:** authentication, cookies, security basics (helmet, rate limiting, CORS).

---

## Stage 7 — Quality

**Goal:** confidence to change things.

- API tests with `node:test` + `supertest`
- Linting/formatting (ESLint + Prettier)
- Structured logging (`pino`)
- GitHub Actions CI running lint + tests

---

## Stage 8 — Getting ready to deploy

**Goal:** run it on the public internet.

- Express serves the built React app in production
- Dockerfile + docker-compose
- Move storage to object storage (S3-compatible, e.g. Cloudflare R2) behind a small storage interface
- Move DB to PostgreSQL if needed
- Pick a host (Fly.io, Render, Railway, a VPS…), HTTPS, backups
