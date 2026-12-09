// The file types we accept, mapped to the extension we store them with.
//
// Why an allowlist instead of "anything starting with image/ or video/"?
// Some "images" are dangerous to serve from our own domain — e.g. SVG can
// contain <script>, which would run as if it were our site (XSS).
// Accepting only known-safe formats avoids that whole class of problems.
//
// Note: the MIME type comes from the uploading browser, so a malicious
// client could lie about it. Checking the real file contents is something
// we'll add later (Stage 5, when we process images anyway).
export const ALLOWED_TYPES = {
  'image/jpeg': { ext: '.jpg', kind: 'image' },
  'image/png': { ext: '.png', kind: 'image' },
  'image/gif': { ext: '.gif', kind: 'image' },
  'image/webp': { ext: '.webp', kind: 'image' },
  'image/avif': { ext: '.avif', kind: 'image' },
  'video/mp4': { ext: '.mp4', kind: 'video' },
  'video/webm': { ext: '.webm', kind: 'video' },
  'video/quicktime': { ext: '.mov', kind: 'video' },
}

// Reverse lookup: '.jpg' → 'image'. Used when listing files on disk.
const KIND_BY_EXT = Object.fromEntries(
  Object.values(ALLOWED_TYPES).map(({ ext, kind }) => [ext, kind]),
)

export function kindFromExtension(ext) {
  return KIND_BY_EXT[ext.toLowerCase()]
}
