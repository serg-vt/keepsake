function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

// A deliberately plain list — the real gallery UI comes in Stage 4.
export function MediaList({ items }) {
  if (items.length === 0) {
    return <p>No media yet — upload something!</p>
  }

  return (
    <ul className="media-list">
      {items.map((item) => (
        <li key={item.id}>
          {item.type === 'image' ? (
            <img src={item.url} alt="" loading="lazy" />
          ) : (
            <video src={item.url} controls preload="metadata" />
          )}
          <small>
            {item.type} · {formatSize(item.size)} · {new Date(item.uploadedAt).toLocaleString()}
          </small>
        </li>
      ))}
    </ul>
  )
}
