import { useRef, useState } from 'react'
import { uploadMedia } from '../api.js'

// Must match the server's allowlist (server/src/mediaTypes.js). This only
// filters the file picker — the server still does the real validation.
const ACCEPT = 'image/jpeg,image/png,image/gif,image/webp,image/avif,video/mp4,video/webm,video/quicktime'

export function UploadForm({ albumId, onUploaded }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    const file = inputRef.current.files[0]
    if (!file) return

    setUploading(true)
    setError(null)
    try {
      const item = await uploadMedia(albumId, file)
      inputRef.current.value = '' // clear the picker
      onUploaded(item)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <form className="toolbar upload" onSubmit={handleSubmit}>
      <input ref={inputRef} type="file" accept={ACCEPT} disabled={uploading} />
      <button type="submit" disabled={uploading}>
        {uploading ? 'Uploading…' : 'Upload'}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
