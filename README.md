# Keepsake

A personal photo & video library: upload your media and let others browse it.

> Status: early development. See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) for what the app
> should do and [docs/ROADMAP.md](docs/ROADMAP.md) for the staged plan.

## Tech stack

| Part     | Tech                                   |
| -------- | -------------------------------------- |
| Frontend | React 19 + Vite                        |
| Backend  | Node.js 22 + Express 5 (ES modules)    |
| Tooling  | npm workspaces, `concurrently`         |

## Project structure

```
keepsake/
├── client/            React app (Vite)
│   └── src/
├── server/            Express API
│   └── src/
│       ├── index.js   entry point — starts the HTTP server
│       ├── app.js     builds the Express app (middleware + routes)
│       ├── config.js  reads environment variables
│       └── routes/    one file per group of endpoints
├── docs/
│   ├── REQUIREMENTS.md  what the app must do (feature IDs)
│   └── ROADMAP.md       staged learning/build plan
└── package.json       root — workspaces & shared scripts
```

## Getting started

Requirements: **Node.js 22+**.

```bash
npm install                          # installs deps for root, server and client
cp server/.env.example server/.env   # optional — defaults work without it
npm run dev                          # starts API (:3000) and web app (:5173)
```

Open http://localhost:5173 — the page should show **Backend status: Connected**.

## Scripts (run from the repo root)

| Command              | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Run server and client together with live reload |
| `npm run dev:server` | Run only the API (`node --watch`)              |
| `npm run dev:client` | Run only the React dev server                  |
| `npm run build`      | Build the client for production into `client/dist` |
| `npm start`          | Run the API without file watching              |

## How the pieces talk

In development the React app (port 5173) calls `fetch('/api/...')`. Vite's dev
server proxies anything under `/api` to Express on port 3000 (see
`client/vite.config.js`), so no CORS setup is needed.
