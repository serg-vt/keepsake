import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from '../config.js'

// SQLite stores the whole database in ONE file. There's no separate
// database server to install or start — perfect for local development.
//
// `node:sqlite` is built into Node (22.13+). Its API is synchronous
// ("DatabaseSync"): a query blocks until it's done. That sounds bad for
// Node, but SQLite queries on a local file take microseconds, so it's the
// simplest correct choice. A network database like PostgreSQL would use an
// async API instead.

let db

// Open the database (once) and return the connection.
export function getDb() {
  if (!db) {
    mkdirSync(path.dirname(config.dbFile), { recursive: true })
    db = new DatabaseSync(config.dbFile)

    // SQLite doesn't enforce foreign keys unless you ask, per connection.
    // Without this, ON DELETE CASCADE and REFERENCES would silently do nothing.
    db.exec('PRAGMA foreign_keys = ON')
    // WAL mode: readers don't block writers. Recommended for web apps.
    db.exec('PRAGMA journal_mode = WAL')
  }
  return db
}

// Run `fn` inside a transaction: either ALL its changes are saved, or —
// if it throws — NONE of them are (ROLLBACK undoes everything since BEGIN).
export function transaction(fn) {
  const conn = getDb()
  conn.exec('BEGIN')
  try {
    const result = fn()
    conn.exec('COMMIT')
    return result
  } catch (err) {
    conn.exec('ROLLBACK')
    throw err
  }
}
