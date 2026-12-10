import { Link, Route, Routes } from 'react-router'
import { AlbumPage } from './pages/AlbumPage.jsx'
import { AlbumsPage } from './pages/AlbumsPage.jsx'

function App() {
  return (
    <main className="app">
      <header>
        <h1>
          <Link to="/">Keepsake</Link>
        </h1>
      </header>

      {/* Each <Route> maps a URL pattern to a page component. */}
      <Routes>
        <Route path="/" element={<AlbumsPage />} />
        <Route path="/albums/:albumId" element={<AlbumPage />} />
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </main>
  )
}

export default App
