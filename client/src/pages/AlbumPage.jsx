import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteAlbum, deleteMedia, getAlbum, listAlbumMedia, renameAlbum } from '../api.js'
import { MediaList } from '../components/MediaList.jsx'
import { UploadForm } from '../components/UploadForm.jsx'

// One album: its name, rename/delete actions, an upload form and its media.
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
      .catch((err) => setError(err.message))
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
      setAlbum(await renameAlbum(albumId, name))
    } catch (err) {
      alert(err.details?.[0]?.message ?? err.message)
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
        <button onClick={handleRename}>Rename</button>
        <button className="danger" onClick={handleDeleteAlbum}>
          Delete album
        </button>
      </div>

      <UploadForm albumId={albumId} onUploaded={handleUploaded} />
      <MediaList items={media} onDelete={handleDeleteMedia} />
    </>
  )
}
