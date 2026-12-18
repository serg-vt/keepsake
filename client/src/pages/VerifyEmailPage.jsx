import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { verifyEmail } from '../api.js'

// Opened from the link in the verification email: /verify-email?token=<token>
// (AUTH-8). Opening the page doesn't verify anything by itself: the page
// sends the token to the server with a POST (see routes/auth.js for why).
export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const navigate = useNavigate()

  // 'verifying' | 'failed'  (on success we leave the page)
  const [state, setState] = useState(token ? 'verifying' : 'failed')

  // In development, React's StrictMode runs every effect TWICE on purpose,
  // to reveal effects that aren't safe to repeat. This one isn't: the
  // second request would find the token already used and fail. A ref
  // survives that double run, so it remembers "already sent".
  const sent = useRef(false)

  useEffect(() => {
    if (!token || sent.current) return
    sent.current = true
    verifyEmail(token)
      .then(() => navigate('/login', { replace: true, state: { verified: true } }))
      .catch(() => setState('failed'))
  }, [token, navigate])

  if (state === 'verifying') return <p>Confirming your email address…</p>
  return (
    <div className="card-form">
      <h2>Link not valid</h2>
      <p>
        This confirmation link is no longer valid: it may have expired, already been used, or a newer link was sent.
      </p>
      <p>
        <Link to="/login">Log in</Link> with your email and password, and you'll be able to request a new link.
      </p>
    </div>
  )
}
