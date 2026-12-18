import { createApp } from './app.js'
import { config } from './config.js'
import { pool } from './db/index.js'
import { migrate } from './db/migrate.js'
import { checkMailer, describeMailer } from './mail/mailer.js'
import { getDummyHash } from './security/passwords.js'
import { ensureUploadsDir } from './storage.js'

// Prepare everything BEFORE accepting requests. ES modules allow `await`
// at the top level of a file.
// 1. bring the database schema up to date (runs new migrations, if any)
try {
  await migrate()
} catch (err) {
  // A refused connection is an AggregateError (Node tried IPv4 AND IPv6)
  // with an empty message, so fall back to its code, e.g. ECONNREFUSED.
  console.error(`[db] cannot reach the database: ${err.message || err.code}`)
  console.error('[db] is PostgreSQL running? Start it with: npm run db:up')
  process.exit(1)
}
// 2. emails: printing them to the console would put secret links in the
//    production logs, so production must have a real SMTP server
if (config.nodeEnv === 'production' && !config.smtpUrl) {
  console.error('[mail] SMTP_URL must be set in production')
  process.exit(1)
}
// 3. create the uploads folder
await ensureUploadsDir()
// 4. prepare the dummy password hash now, so the first login with an unknown
//    email isn't slower than the others (which would reveal it's unknown)
await getDummyHash()

const app = createApp()

const server = app.listen(config.port, () => {
  // Print where the database is, but never the password.
  const db = new URL(config.databaseUrl)
  console.log(`[server] ${config.nodeEnv} mode — listening on http://localhost:${config.port}`)
  console.log(`[server] database: ${db.host}${db.pathname}`)
  console.log(`[server] uploads:  ${config.uploadsDir}`)
  console.log(`[server] emails:   ${describeMailer()}`)

  // Check the mail server in the background: a warning, not a reason to stop.
  checkMailer().then((problem) => {
    if (problem) {
      console.warn(`[mail] WARNING: cannot reach the mail server (${problem}). Emails won't arrive.`)
      console.warn('[mail] Is Mailpit running? Start it with: npm run db:up')
    }
  })
})

// Graceful shutdown: on Ctrl+C (SIGINT) or when a host/`node --watch` stops
// us (SIGTERM), stop accepting new requests, let running ones finish, then
// close the database connections — instead of cutting everything off mid-query.
function shutdown(signal) {
  console.log(`[server] ${signal} received, shutting down…`)
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
