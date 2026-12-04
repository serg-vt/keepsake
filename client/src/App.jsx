import { useEffect, useState } from 'react'

function App() {
  const [health, setHealth] = useState({ state: 'loading' })

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => setHealth({ state: 'ok', data }))
      .catch((error) => setHealth({ state: 'error', message: error.message }))
  }, [])

  return (
    <main className="app">
      <h1>Keepsake</h1>
      <p>Your photo &amp; video library.</p>

      <section className="status">
        <h2>Backend status</h2>
        {health.state === 'loading' && <p>Checking…</p>}
        {health.state === 'ok' && (
          <p className="ok">
            Connected — API is <strong>{health.data.status}</strong> (uptime{' '}
            {Math.round(health.data.uptime)}s)
          </p>
        )}
        {health.state === 'error' && (
          <p className="error">
            Cannot reach the API ({health.message}). Is the server running?
          </p>
        )}
      </section>
    </main>
  )
}

export default App
