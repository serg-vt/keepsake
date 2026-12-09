import { createApp } from './app.js'
import { config } from './config.js'
import { ensureUploadsDir } from './storage.js'

// ES modules allow `await` at the top level of a file — no wrapper needed.
// We create the uploads folder BEFORE accepting any requests.
await ensureUploadsDir()

const app = createApp()

app.listen(config.port, () => {
  console.log(`[server] ${config.nodeEnv} mode — listening on http://localhost:${config.port}`)
  console.log(`[server] storing uploads in ${config.uploadsDir}`)
})
