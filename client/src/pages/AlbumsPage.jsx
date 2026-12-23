import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { createAlbum, listAlbums } from '../api.js'

// Main page: the albums you can see (newest first) and a form to create one.
// The server decides which albums those are: public ones plus your own.
export function AlbumsPage() {
  const [albums, setAlbums] = useState(null) // null = still loading
  const [error, setError] = useState(null)

  useEffect(() => {
    listAlbums()
      .then(setAlbums)
      .catch((err) => setError(err.message))
  }, [])

  function handleCreated(album) {
    setAlbums((current) => [album, ...current])
  }

  return (
    <>
      <CreateAlbumForm onCreated={handleCreated} />

      {error && <p className="error">Could not load albums: {error}</p>}
      {!error && albums === null && <p>Loading…</p>}
      {albums?.length === 0 && <p>No albums yet. Create your first one above.</p>}

      {albums?.length > 0 && (
        <ul className="album-list">
          {albums.map((album) => (
            <li key={album.id}>
              <Link to={`/albums/${album.id}`}>
                <strong>
                  {album.name}
                  {/* Only the owner ever receives their private albums (VIS-4). */}
                  {album.visibility === 'private' && <span className="badge">Private</span>}
                </strong>
                <small title={`@${album.owner.username}`}>by {album.owner.displayName}</small>
                <small>
                  {album.mediaCount} {album.mediaCount === 1 ? 'file' : 'files'}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function CreateAlbumForm({ onCreated }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const album = await createAlbum(name)
      setName('')
      onCreated(album)
    } catch (err) {
      // Show the server's validation message, e.g. "Album name is required".
      setError(err.details?.[0]?.message ?? err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="toolbar" onSubmit={handleSubmit}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New album name"
        maxLength={100}
        disabled={saving}
      />
      <button type="submit" disabled={saving}>
        Create album
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
