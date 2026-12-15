import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { checkInvite, fieldError, register } from '../api.js'
import { nameOf, useAuth } from '../auth/authContext.js'

// Opened from an invite link: /register?invite=<token> (INV-5).
export function RegisterPage() {
  const [searchParams] = useSearchParams()
  const invite = searchParams.get('invite')
  const { user, logout } = useAuth()

  // 'checking' | 'valid' | 'invalid'
  const [inviteState, setInviteState] = useState(invite ? 'checking' : 'invalid')

  // Check the link first, so an expired one shows a clear message right
  // away instead of after filling in the whole form (INV-4).
  useEffect(() => {
    if (!invite) return
    checkInvite(invite)
      .then(() => setInviteState('valid'))
      .catch(() => setInviteState('invalid'))
  }, [invite])

  if (user) {
    return (
      <div className="card-form">
        <h2>Create an account</h2>
        <p>
          You're logged in as <strong>{nameOf(user)}</strong>. Log out first to register a new account with this
          invite.
        </p>
        <button onClick={logout}>Log out</button>
      </div>
    )
  }
  if (inviteState === 'checking') return <p>Checking your invite…</p>
  if (inviteState === 'invalid') {
    return (
      <div className="card-form">
        <h2>Invite not valid</h2>
        <p>This invite link is no longer valid: it may have expired or already been used. Ask for a new one.</p>
      </div>
    )
  }
  return <RegisterForm invite={invite} />
}

function RegisterForm({ invite }) {
  const navigate = useNavigate()
  const [fields, setFields] = useState({ email: '', username: '', displayName: '', password: '', repeat: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // One change handler for all inputs: the input's `name` says which field.
  function handleChange(event) {
    setFields((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    // Checked only here in the browser: the server never sees "repeat".
    if (fields.password !== fields.repeat) {
      setError({ details: [{ field: 'repeat', message: 'Passwords do not match' }] })
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const { email, username, displayName, password } = fields
      await register({ invite, email, username, displayName, password })
      navigate('/login', { replace: true, state: { registered: true, email: fields.email } })
    } catch (err) {
      setError(err)
      setSubmitting(false)
    }
  }

  // Server validation errors are shown next to their field; anything else
  // (e.g. the invite expired meanwhile) at the bottom.
  const generalError = error && !error.details?.length ? error.message : null

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h2>Create your account</h2>

      <Field label="Email (used to log in, never shown to others)" error={fieldError(error, 'email')}>
        <input name="email" type="email" autoComplete="email" value={fields.email} onChange={handleChange} required />
      </Field>
      <Field label="Username (public, unique)" error={fieldError(error, 'username')}>
        <input
          name="username"
          autoComplete="username"
          value={fields.username}
          onChange={handleChange}
          minLength={3}
          maxLength={32}
          required
        />
      </Field>
      <Field label="Display name (optional)" error={fieldError(error, 'displayName')}>
        <input
          name="displayName"
          value={fields.displayName}
          onChange={handleChange}
          maxLength={32}
          placeholder="Shown instead of your username"
        />
      </Field>
      <Field label="Password (at least 8 characters)" error={fieldError(error, 'password')}>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          value={fields.password}
          onChange={handleChange}
          minLength={8}
          required
        />
      </Field>
      <Field label="Repeat password" error={fieldError(error, 'repeat')}>
        <input
          name="repeat"
          type="password"
          autoComplete="new-password"
          value={fields.repeat}
          onChange={handleChange}
          required
        />
      </Field>

      {generalError && <p className="error">{generalError}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Creating account…' : 'Create account'}
      </button>
    </form>
  )
}

function Field({ label, error, children }) {
  return (
    <label>
      {label}
      {children}
      {error && <span className="error">{error}</span>}
    </label>
  )
}
