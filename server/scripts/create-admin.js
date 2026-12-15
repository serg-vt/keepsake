// Creates an admin account (ADM-1). Run from the repo root:
//
//   npm run create-admin
//
// Why a script and not a web page? Only someone who can already run
// commands on the server can use it — so it adds no new way in. The
// password is asked at a hidden prompt, never passed as a command argument,
// so it doesn't end up in your shell history.

import { pool } from '../src/db/index.js'
import { migrate } from '../src/db/migrate.js'
import { HttpError } from '../src/errors.js'
import { createUser } from '../src/services/usersService.js'
import { displayNameField, emailField, passwordField, usernameField } from '../src/validation/userFields.js'
import { createPrompt } from './lib/prompt.js'

const prompt = createPrompt()

// Ask until the answer passes the zod schema; returns the cleaned value.
async function askValid(question, schema, { hidden = false } = {}) {
  for (;;) {
    const answer = hidden ? await prompt.askHidden(question) : await prompt.ask(question)
    const result = schema.safeParse(answer)
    if (result.success) return result.data
    console.log(`  ✗ ${result.error.issues[0].message}`)
    if (!prompt.isTerminal) process.exit(1) // piped input: don't loop forever
  }
}

try {
  await migrate() // make sure the tables exist

  console.log('Create an admin account\n')
  if (!prompt.isTerminal) {
    console.log('(input is not an interactive terminal — reading answers from stdin)\n')
  }

  const email = await askValid('Email (used to log in): ', emailField)
  const username = await askValid('Username (public): ', usernameField)
  const displayName = await askValid('Display name (optional, Enter to skip): ', displayNameField)

  let password
  for (;;) {
    password = await askValid('Password (hidden): ', passwordField, { hidden: true })
    const again = await prompt.askHidden('Repeat password: ')
    if (again === password) break
    console.log('  ✗ Passwords do not match, try again.')
    if (!prompt.isTerminal) process.exit(1)
  }

  // emailVerified: we created it ourselves on the server, no need to confirm.
  const user = await createUser({ email, username, displayName, password, role: 'admin', emailVerified: true })
  console.log(`\n✓ Admin "${user.username}" created. Log in with ${user.email}.`)
} catch (err) {
  // An existing account is never modified: the unique indexes reject it.
  if (err instanceof HttpError) {
    console.error(`\n✗ ${err.message}. Nothing was changed.`)
  } else {
    console.error('\n✗ Failed:', err.message || err.code)
  }
  process.exitCode = 1
} finally {
  prompt.close()
  await pool.end() // close DB connections so the process can exit
}
