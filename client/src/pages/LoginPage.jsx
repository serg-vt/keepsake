import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/authContext.js'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Set by RegisterPage (just registered) or RequireAuth (where to go back to).
  const justRegistered = location.state?.registered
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
      setError(err.message) // e.g. "Invalid email or password" or the rate-limit message
      setSubmitting(false)
    }
  }

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h2>Log in</h2>
      {justRegistered && <p className="ok">Your account was created. You can log in now.</p>}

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

      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Logging in…' : 'Log in'}
      </button>
      <p className="hint">Registration is by invitation only. Ask an admin for an invite link.</p>
    </form>
  )
}
