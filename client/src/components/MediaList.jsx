function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

// A deliberately plain grid — the real gallery UI comes in a later stage.
// `onDelete` is only passed when the user may delete (the album's owner);
// without it, no Delete buttons are shown.
export function MediaList({ items, onDelete }) {
  if (items.length === 0) {
    return <p>This album is empty.{onDelete && ' Upload a photo or video above.'}</p>
  }

  return (
    <ul className="media-list">
      {items.map((item) => (
        <li key={item.id}>
          {item.type === 'image' ? (
            <img src={item.url} alt={item.originalName} loading="lazy" />
          ) : (
            <video src={item.url} controls preload="metadata" />
          )}
          <span className="media-name" title={item.originalName}>
            {item.originalName}
          </span>
          <small>
            {formatSize(item.size)} · {new Date(item.createdAt).toLocaleString()}
          </small>
          {onDelete && (
            <button className="danger" onClick={() => onDelete(item)}>
              Delete
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
