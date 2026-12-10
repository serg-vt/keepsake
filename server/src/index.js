import { createApp } from './app.js'
import { config } from './config.js'
import { migrate } from './db/migrate.js'
import { ensureUploadsDir } from './storage.js'

// Prepare everything BEFORE accepting requests:
// 1. bring the database schema up to date (runs new migrations, if any)
migrate()
// 2. create the uploads folder. ES modules allow `await` at the top level.
await ensureUploadsDir()

const app = createApp()

app.listen(config.port, () => {
  console.log(`[server] ${config.nodeEnv} mode — listening on http://localhost:${config.port}`)
  console.log(`[server] database: ${config.dbFile}`)
  console.log(`[server] uploads:  ${config.uploadsDir}`)
})
