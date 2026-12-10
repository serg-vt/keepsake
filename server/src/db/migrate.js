import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { getDb, transaction } from './index.js'

// A tiny migration runner.
//
// The database structure (schema) changes as the app grows. Instead of
// editing tables by hand, every change is a numbered .sql file in
// db/migrations/, e.g. 001_albums_media.sql, 002_users.sql …
//
// The runner remembers which files it has already applied (in the
// schema_migrations table) and applies only the new ones, in order.
// So every copy of the app — yours, a teammate's, production — ends up
// with exactly the same schema.
//
// Golden rule: never edit a migration that has already been applied
// somewhere. Add a new one instead.

const migrationsDir = path.join(import.meta.dirname, 'migrations')

export function migrate() {
  const db = getDb()

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `)

  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations').all().map((row) => row.version),
  )

  // File names start with a zero-padded number, so sorting them as
  // strings gives the right order.
  const files = readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort()

  for (const file of files) {
    if (applied.has(file)) continue

    const sql = readFileSync(path.join(migrationsDir, file), 'utf8')

    // Apply the migration and record it in ONE transaction: if the SQL
    // fails halfway, nothing is changed and it isn't marked as applied.
    transaction(() => {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
        file,
        new Date().toISOString(),
      )
    })

    console.log(`[db] applied migration ${file}`)
  }
}
