import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { checkPasswordReset, fieldError, resetPassword } from '../api.js'
import { useAuth } from '../auth/authContext.js'

// Opened from the link in the reset email: /reset-password?token=<token>
// (AUTH-9). Like the registration page, it checks the link first.
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  // 'checking' | 'valid' | 'invalid'
  const [linkState, setLinkState] = useState(token ? 'checking' : 'invalid')

  // Only CHECKING here, which changes nothing — so React's StrictMode
  // running it twice in development is harmless (unlike VerifyEmailPage).
  useEffect(() => {
    if (!token) return
    checkPasswordReset(token)
      .then(() => setLinkState('valid'))
      .catch(() => setLinkState('invalid'))
  }, [token])

  if (linkState === 'checking') return <p>Checking your link…</p>
  if (linkState === 'invalid') {
    return (
      <div className="card-form">
        <h2>Link not valid</h2>
        <p>
          This password reset link is no longer valid: it may have expired (links last 30 minutes), already been
          used, or a newer link was sent.
        </p>
        <Link to="/forgot-password">Request a new link</Link>
      </div>
    )
  }
  return <ResetPasswordForm token={token} />
}

function ResetPasswordForm({ token }) {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (password !== repeat) {
      setError({ details: [{ field: 'repeat', message: 'Passwords do not match' }] })
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await resetPassword(token, password)
      // The server ended every session (AUTH-10), maybe including this
      // browser's. logout() makes the app forget the user too; otherwise
      // the login page would think we're still logged in and skip itself.
      await logout()
      navigate('/login', { replace: true, state: { passwordReset: true } })
    } catch (err) {
      setError(err)
      setSubmitting(false)
    }
  }

  // Field errors next to their field; anything else (e.g. the link expired
  // while the form was open) at the bottom.
  const generalError = error && !error.details?.length ? error.message : null

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h2>Choose a new password</h2>
      <label>
        New password (at least 8 characters)
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />
        {fieldError(error, 'password') && <span className="error">{fieldError(error, 'password')}</span>}
      </label>
      <label>
        Repeat new password
        <input
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          required
        />
        {fieldError(error, 'repeat') && <span className="error">{fieldError(error, 'repeat')}</span>}
      </label>
      {generalError && <p className="error">{generalError}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : 'Set new password'}
      </button>
    </form>
  )
}
