import path from 'node:path'

// Central place for configuration.
// Values come from environment variables (loaded from server/.env in dev),
// with sensible defaults so the app runs out of the box.

// import.meta.dirname = the folder this file lives in (server/src).
// It's the ES-module replacement for CommonJS' __dirname.
const serverRoot = path.resolve(import.meta.dirname, '..')

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // Where uploaded files are stored. A relative value is resolved against
  // server/ (not against the folder you happened to start node from).
  // path.resolve() leaves an absolute path unchanged.
  uploadsDir: path.resolve(serverRoot, process.env.UPLOADS_DIR || 'uploads'),

  // PostgreSQL connection string: postgres://user:password@host:port/database
  // The default matches docker-compose.yml, so local development needs no setup.
  databaseUrl: process.env.DATABASE_URL || 'postgres://keepsake:keepsake@localhost:5432/keepsake',

  // Public address of the web app, used to build links (e.g. invite links).
  appUrl: process.env.APP_URL || 'http://localhost:5173',

  // How long an invite link stays valid (INV-2).
  inviteTtlHours: Number(process.env.INVITE_TTL_HOURS) || 24,

  // How long a login lasts before the user must log in again.
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS) || 30,

  // Largest accepted upload, in megabytes.
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 500,
}
