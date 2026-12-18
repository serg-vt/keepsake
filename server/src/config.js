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

  // How long an email verification link stays valid (AUTH-8).
  verifyEmailTtlHours: Number(process.env.VERIFY_EMAIL_TTL_HOURS) || 8,

  // How long a password reset link stays valid (AUTH-9). Short, because
  // whoever has this link can take over the account.
  resetPasswordTtlMinutes: Number(process.env.RESET_PASSWORD_TTL_MINUTES) || 30,

  // How long a login lasts before the user must log in again.
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS) || 30,

  // Largest accepted upload, in megabytes.
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 500,

  // Where to send emails: an SMTP server address, smtp://user:pass@host:port
  // In development that's Mailpit from docker-compose.yml. Empty = don't
  // send at all, just print emails to the console (see mail/mailer.js).
  smtpUrl: process.env.SMTP_URL ?? 'smtp://localhost:1025',

  // The sender shown in emails.
  mailFrom: process.env.MAIL_FROM || 'Keepsake <no-reply@keepsake.local>',
}
