import { useState } from 'react'
import { useNavigate } from 'react-router'
import { fieldError } from '../api.js'
import { useAuth } from '../auth/authContext.js'

// Settings (USR-1): the user's own account. Two independent forms, each
// with its own state, so an error in one doesn't show up in the other.
export function SettingsPage() {
  const { user } = useAuth()

  return (
    <div className="settings">
      <h2>Settings</h2>

      {/* Read-only for now: changing them comes later (FUT-1, FUT-2). */}
      <dl className="account-info">
        <dt>Username</dt>
        <dd>@{user.username}</dd>
        <dt>Email</dt>
        <dd>
          {user.email} <span className="hint">(only you can see this)</span>
        </dd>
      </dl>

      <DisplayNameForm />
      <DeleteAccountForm />
    </div>
  )
}

// USR-2: set, change or clear the display name.
function DisplayNameForm() {
  const { user, updateProfile } = useAuth()
  const [displayName, setDisplayName] = useState(user.displayName ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      // '' is fine: the server turns it into null ("no display name").
      await updateProfile(displayName)
      setSaved(true)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h3>Display name</h3>
      <p className="hint">
        Shown to others instead of your username. Leave it empty to show <strong>{user.username}</strong>.
      </p>
      <label>
        Display name
        <input
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value)
            setSaved(false)
          }}
          maxLength={32}
          placeholder={user.username}
        />
      </label>
      {error && <p className="error">{fieldError(error, 'displayName') ?? error.message}</p>}
      {saved && <p className="ok">Saved.</p>}
      <button type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}

// USR-5: delete the account after confirming with the password.
function DeleteAccountForm() {
  const { deleteAccount } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    // The password already proves it's you; confirm() guards against a
    // slip of the finger. Both, because this can't be undone.
    if (!confirm('Delete your account, all your albums and all their files? This cannot be undone.')) return

    setDeleting(true)
    setError(null)
    try {
      await deleteAccount(password)
      // deleteAccount() has logged us out; both updates happen in the same
      // render, so the login page (guests only) shows with our message.
      navigate('/login', { replace: true, state: { accountDeleted: true } })
    } catch (err) {
      setError(err) // wrong password, only admin, too many attempts
      setDeleting(false)
    }
  }

  return (
    <form className="card-form danger-zone" onSubmit={handleSubmit}>
      <h3>Delete account</h3>
      <p className="hint">
        Permanently deletes your account, all your albums and every photo and video in them. You'll be logged out
        everywhere.
      </p>
      <label>
        Your password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p className="error">{fieldError(error, 'password') ?? error.message}</p>}
      <button type="submit" className="danger" disabled={deleting}>
        {deleting ? 'Deleting…' : 'Delete my account'}
      </button>
    </form>
  )
}
