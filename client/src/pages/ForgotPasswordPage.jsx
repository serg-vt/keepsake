import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { requestPasswordReset } from '../api.js'
import { DevMailHint } from '../components/DevMailHint.jsx'

// "Forgot password" (AUTH-9): ask for a reset link by email.
export function ForgotPasswordPage() {
  const location = useLocation()
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(err.message) // e.g. too many requests
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    // Deliberately vague: the server doesn't tell us whether the email has
    // an account, so the page can't either.
    return (
      <div className="card-form">
        <h2>Check your email</h2>
        <p>
          If <strong>{email}</strong> belongs to an account, we've sent it a link to choose a new password. The link
          is valid for 30 minutes.
          <DevMailHint />
        </p>
        <Link to="/login">Back to log in</Link>
      </div>
    )
  }

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h2>Forgot password</h2>
      <p>Enter the email you log in with, and we'll send you a link to choose a new password.</p>
      <label>
        Email
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Sending…' : 'Send reset link'}
      </button>
      <Link to="/login">Back to log in</Link>
    </form>
  )
}
