# Keepsake

A personal photo & video library: upload your media and let others browse it.

> Status: early development. See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) for what the app
> should do and [docs/ROADMAP.md](docs/ROADMAP.md) for the staged plan.

## Tech stack

| Part     | Tech                                   |
| -------- | -------------------------------------- |
| Frontend | React 19 + Vite, React Router          |
| Backend  | Node.js 22 + Express 5 (ES modules)    |
| Database | PostgreSQL 18 (in Docker), `pg` driver |
| Uploads  | `multer`, files stored on disk         |
| Validation | `zod`                                |
| Email    | `nodemailer`; Mailpit (in Docker) catches emails in development |
| Tooling  | npm workspaces, `concurrently`         |

## Project structure

```
keepsake/
├── client/                React app (Vite)
│   └── src/
│       ├── api.js         all calls to the backend
│       ├── pages/         one component per URL (routes in App.jsx)
│       └── components/    reusable pieces
├── server/                Express API
│   ├── requests.http      example API requests (VS Code REST Client)
│   ├── uploads/           uploaded files (git-ignored, created on start)
│   ├── scripts/           command-line tools (create-admin)
│   └── src/
│       ├── index.js       entry point — runs migrations, starts the HTTP server
│       ├── app.js         builds the Express app (middleware + routes)
│       ├── config.js      reads environment variables
│       ├── permissions.js who may see / change what (authorisation rules)
│       ├── routes/        HTTP layer: read request → call service → send response
│       │                  (incl. files.js: serves uploads after a permission check)
│       ├── services/      business rules (e.g. deleting an album deletes its files)
│       ├── repositories/  data access: the only place with SQL
│       ├── db/            connection, migration runner, migrations/*.sql
│       ├── mail/          sending emails (nodemailer) and email texts
│       ├── security/      password hashing (scrypt), random tokens
│       ├── validation/    shared zod rules (e.g. user fields)
│       └── middleware/    auth, logging, validation, uploads, 404 & error handling
├── docs/
│   ├── REQUIREMENTS.md  what the app must do (feature IDs)
│   └── ROADMAP.md       staged learning/build plan
├── docker-compose.yml   local PostgreSQL and Mailpit (fake email inbox)
└── package.json         root — workspaces & shared scripts
```

## Getting started

Requirements: **Node.js 22+** and **Docker Desktop** (running).

```bash
npm install                          # installs deps for root, server and client
cp server/.env.example server/.env   # optional — defaults work without it
npm run dev                          # starts PostgreSQL + Mailpit (Docker), API (:3000) and web app (:5173)
npm run create-admin                 # once: create your admin account (in a second terminal)
```

Open http://localhost:5173, log in with your admin account, and create your first
album. Invite others from the **Admin** page. The database tables
(migrations) and the uploads folder are created automatically on start.

**Emails in development** (verification and password reset links) are not really sent:
they land in Mailpit's inbox at http://localhost:8025. To print them to the server console
instead, set `SMTP_URL=` (empty) in `server/.env`.

To start over with an empty library: stop the server, run `npm run db:reset`,
and delete `server/uploads/`.

## Scripts (run from the repo root)

| Command              | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Run server and client together with live reload |
| `npm run dev:server` | Run only the API (`node --watch`)              |
| `npm run dev:client` | Run only the React dev server                  |
| `npm run build`      | Build the client for production into `client/dist` |
| `npm start`          | Run the API without file watching              |
| `npm run db:up`      | Start PostgreSQL and Mailpit in Docker (also runs automatically before `npm run dev`) |
| `npm run db:down`    | Stop PostgreSQL (data is kept)                 |
| `npm run db:psql`    | Open a SQL console (`\dt` lists tables, `\q` quits) |
| `npm run db:reset`   | **Delete all data** and start an empty database |
| `npm run create-admin` | Create an admin account (asks for email, username, password) |

## How the pieces talk

In development the React app (port 5173) calls `fetch('/api/...')`. Vite's dev
server proxies anything under `/api` and `/uploads` to Express on port 3000
(see `client/vite.config.js`), so no CORS setup is needed.

Inside the server, a request flows through three layers:

```
routes/  (HTTP)  →  services/  (rules)  →  repositories/  (SQL)  →  PostgreSQL
```
