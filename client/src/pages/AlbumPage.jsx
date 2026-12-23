import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteAlbum, deleteMedia, getAlbum, listAlbumMedia, updateAlbum } from '../api.js'
import { MediaList } from '../components/MediaList.jsx'
import { UploadForm } from '../components/UploadForm.jsx'

// One album: its name, its media and, for the owner, the actions
// (rename, visibility, delete, upload). The server tells us whether we may
// edit (album.canEdit); hiding the buttons is just for convenience, the
// server checks every request anyway (NFR-2).
export function AlbumPage() {
  // useParams() reads the :albumId part of the URL /albums/:albumId.
  const { albumId } = useParams()
  const navigate = useNavigate()

  const [album, setAlbum] = useState(null)
  const [media, setMedia] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    // Load the album and its media in parallel.
    Promise.all([getAlbum(albumId), listAlbumMedia(albumId)])
      .then(([album, media]) => {
        setAlbum(album)
        setMedia(media)
      })
      // 404 also covers someone else's private album: the server doesn't
      // tell us it exists (VIS-6), so neither can we.
      .catch((err) => setError(err.status === 404 ? 'Album not found.' : err.message))
  }, [albumId])

  if (error) {
    return (
      <>
        <p className="error">{error}</p>
        <Link to="/">← All albums</Link>
      </>
    )
  }
  if (!album) return <p>Loading…</p>

  function handleUploaded(item) {
    setMedia((current) => [...current, item]) // upload order: new ones last
    setAlbum((current) => ({ ...current, mediaCount: current.mediaCount + 1 }))
  }

  async function handleDeleteMedia(item) {
    if (!confirm(`Delete "${item.originalName}"?`)) return
    try {
      await deleteMedia(item.id)
      setMedia((current) => current.filter((m) => m.id !== item.id))
      setAlbum((current) => ({ ...current, mediaCount: current.mediaCount - 1 }))
    } catch (err) {
      alert(err.message)
    }
  }

  async function handleRename() {
    const name = prompt('New album name', album.name)
    if (name === null) return // cancelled
    try {
      setAlbum(await updateAlbum(albumId, { name }))
    } catch (err) {
      alert(err.details?.[0]?.message ?? err.message)
    }
  }

  async function handleToggleVisibility() {
    const visibility = album.visibility === 'private' ? 'public' : 'private'
    if (visibility === 'public' && !confirm(`Make "${album.name}" visible to all users?`)) return
    try {
      setAlbum(await updateAlbum(albumId, { visibility }))
    } catch (err) {
      alert(err.message)
    }
  }

  async function handleDeleteAlbum() {
    if (!confirm(`Delete album "${album.name}" and all ${album.mediaCount} files in it?`)) return
    try {
      await deleteAlbum(albumId)
      navigate('/') // back to the album list
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <>
      <Link to="/">← All albums</Link>

      <div className="album-header">
        <h2>{album.name}</h2>
        {album.canEdit ? (
          <>
            <button onClick={handleRename}>Rename</button>
            <button onClick={handleToggleVisibility}>
              {album.visibility === 'private' ? 'Make public' : 'Make private'}
            </button>
            <button className="danger" onClick={handleDeleteAlbum}>
              Delete album
            </button>
          </>
        ) : (
          <small title={`@${album.owner.username}`}>by {album.owner.displayName}</small>
        )}
      </div>

      {album.canEdit && (
        <p className="visibility-note">
          {album.visibility === 'private'
            ? 'Private: only you can see this album.'
            : 'Public: everyone with an account can see this album.'}
        </p>
      )}

      {album.canEdit && <UploadForm albumId={albumId} onUploaded={handleUploaded} />}
      <MediaList items={media} onDelete={album.canEdit ? handleDeleteMedia : undefined} />
    </>
  )
}
