import { useEffect, useState } from 'react'
import { getHealth, listMedia } from './api.js'
import { MediaList } from './components/MediaList.jsx'
import { UploadForm } from './components/UploadForm.jsx'

function App() {
  const [apiOnline, setApiOnline] = useState(null) // null = still checking
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    getHealth()
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false))

    listMedia()
      .then(setItems)
      .catch((err) => setError(err.message))
  }, [])

  // Put the new item at the top instead of re-fetching the whole list.
  function handleUploaded(item) {
    setItems((current) => [item, ...current])
  }

  return (
    <main className="app">
      <header>
        <h1>Keepsake</h1>
        <span className={`api-status ${apiOnline ? 'ok' : 'error'}`}>
          {apiOnline === null ? 'Checking API…' : apiOnline ? 'API online' : 'API offline'}
        </span>
      </header>

      <UploadForm onUploaded={handleUploaded} />

      {error ? <p className="error">Could not load media: {error}</p> : <MediaList items={items} />}
    </main>
  )
}

export default App
