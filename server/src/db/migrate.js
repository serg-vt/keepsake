import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { pool, transaction } from './index.js'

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

export async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)

  const { rows } = await pool.query('SELECT version FROM schema_migrations')
  const applied = new Set(rows.map((row) => row.version))

  // File names start with a zero-padded number, so sorting them as
  // strings gives the right order.
  const files = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql')).sort()

  for (const file of files) {
    if (applied.has(file)) continue

    const sql = await readFile(path.join(migrationsDir, file), 'utf8')

    // Apply the migration and record it in ONE transaction. PostgreSQL can
    // even roll back CREATE TABLE / ALTER TABLE, so if the SQL fails halfway,
    // nothing is changed and the file isn't marked as applied.
    await transaction(async (client) => {
      await client.query(sql) // a query without parameters may contain several statements
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file])
    })

    console.log(`[db] applied migration ${file}`)
  }
}
