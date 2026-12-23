import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { resendVerificationEmail } from '../api.js'
import { useAuth } from '../auth/authContext.js'
import { DevMailHint } from '../components/DevMailHint.jsx'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Set by RegisterPage (just registered), VerifyEmailPage (just verified),
  // ResetPasswordPage (new password set) or RequireAuth (where to go back to).
  const justRegistered = location.state?.registered
  const justVerified = location.state?.verified
  const passwordReset = location.state?.passwordReset
  const accountDeleted = location.state?.accountDeleted
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
      // Back to the page the user originally wanted, or the main page.
      navigate(location.state?.from?.pathname ?? '/', { replace: true })
    } catch (err) {
      setError(err) // e.g. "Invalid email or password", not verified, or the rate-limit message
      setSubmitting(false)
    }
  }

  // The server tells us WHY with a code, so we don't have to compare
  // message texts (which may change).
  const notVerified = error?.code === 'EMAIL_NOT_VERIFIED'

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h2>Log in</h2>
      {justRegistered && (
        <p className="ok">
          Your account was created. We sent a confirmation link to <strong>{location.state.email}</strong>: open it,
          then log in here.
          <DevMailHint />
        </p>
      )}
      {justVerified && <p className="ok">Your email address is confirmed. You can log in now.</p>}
      {passwordReset && (
        <p className="ok">Your password was changed and you were logged out everywhere. Log in with the new one.</p>
      )}
      {accountDeleted && <p className="ok">Your account and all its albums were deleted.</p>}

      <label>
        Email
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>

      {error && <p className="error">{error.message}</p>}
      {notVerified && <ResendVerification email={email} />}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Logging in…' : 'Log in'}
      </button>
      {/* `state` hands the typed email to the next page, so it needn't be typed again. */}
      <Link to="/forgot-password" state={{ email }}>
        Forgot password?
      </Link>
      <p className="hint">Registration is by invitation only. Ask an admin for an invite link.</p>
    </form>
  )
}

// "Didn't get the email?" — asks the server to send a new link (AUTH-8).
function ResendVerification({ email }) {
  // 'idle' | 'sending' | 'sent'
  const [state, setState] = useState('idle')
  const [error, setError] = useState(null)

  async function handleClick() {
    setState('sending')
    setError(null)
    try {
      await resendVerificationEmail(email)
      setState('sent')
    } catch (err) {
      setError(err.message) // e.g. too many requests
      setState('idle')
    }
  }

  if (state === 'sent') {
    return (
      <p className="ok">
        A new link is on its way. Check your inbox (and the spam folder).
        <DevMailHint />
      </p>
    )
  }
  return (
    <p>
      {/* type="button": a plain <button> inside a <form> would SUBMIT the form. */}
      <button type="button" onClick={handleClick} disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send a new link'}
      </button>
      {error && <span className="error"> {error}</span>}
    </p>
  )
}
