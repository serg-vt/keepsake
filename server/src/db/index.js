import pg from 'pg'
import { config } from '../config.js'

// PostgreSQL runs as a separate server (in Docker locally). We talk to it
// over the network with the `pg` driver, so every query is ASYNC:
//   const { rows } = await pool.query('SELECT …', [values])
//
// A Pool keeps a few connections open and lends one to each query, instead
// of opening a new connection (slow) every time.
export const pool = new pg.Pool({ connectionString: config.databaseUrl })

// Without this, an idle connection that drops (e.g. the database restarts)
// would emit an unhandled 'error' event and crash the whole server.
pool.on('error', (err) => {
  console.error('[db] idle connection error:', err.message)
})

// Run `fn` inside a transaction: either ALL its changes are saved, or —
// if it throws — NONE of them are (ROLLBACK undoes everything since BEGIN).
//
// A transaction must run on ONE connection, so we check out a dedicated
// client from the pool and pass it to `fn`. Every query that belongs to the
// transaction must use that client, not the pool — that's why repository
// functions accept an optional `db` argument.
export async function transaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    // ALWAYS give the connection back, success or failure — otherwise the
    // pool slowly runs out of connections and the app hangs.
    client.release()
  }
}
