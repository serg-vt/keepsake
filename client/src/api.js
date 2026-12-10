// Small helpers for talking to our backend.
// Keeping fetch calls in one place means components stay simple.

async function request(url, options = {}) {
  const res = await fetch(url, options)

  // 204 No Content has no body to parse.
  const body = res.status === 204 ? null : await res.json().catch(() => null)

  if (!res.ok) {
    // Our server always answers errors as { error: { message, details? } }.
    const error = new Error(body?.error?.message || `HTTP ${res.status}`)
    error.details = body?.error?.details
    throw error
  }
  return body
}

function sendJson(url, method, data) {
  return request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// ---- Albums ----

export async function listAlbums() {
  const { items } = await request('/api/albums')
  return items
}

export function getAlbum(albumId) {
  return request(`/api/albums/${albumId}`)
}

export function createAlbum(name) {
  return sendJson('/api/albums', 'POST', { name })
}

export function renameAlbum(albumId, name) {
  return sendJson(`/api/albums/${albumId}`, 'PATCH', { name })
}

export function deleteAlbum(albumId) {
  return request(`/api/albums/${albumId}`, { method: 'DELETE' })
}

// ---- Media ----

export async function listAlbumMedia(albumId) {
  const { items } = await request(`/api/albums/${albumId}/media`)
  return items
}

export function uploadMedia(albumId, file) {
  // FormData builds a multipart/form-data body — the format multer expects.
  // Don't set Content-Type yourself: the browser adds it with the correct
  // "boundary" value that separates the parts.
  const form = new FormData()
  form.append('file', file)
  return request(`/api/albums/${albumId}/media`, { method: 'POST', body: form })
}

export function deleteMedia(mediaId) {
  return request(`/api/media/${mediaId}`, { method: 'DELETE' })
}
