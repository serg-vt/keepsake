// Small helpers for talking to our backend.
// Keeping fetch calls in one place means components stay simple.

async function request(url, options) {
  const res = await fetch(url, options)
  const body = await res.json().catch(() => null)

  if (!res.ok) {
    // Our server always answers errors as { error: { message } }.
    throw new Error(body?.error?.message || `HTTP ${res.status}`)
  }
  return body
}

export function getHealth() {
  return request('/api/health')
}

export async function listMedia() {
  const { items } = await request('/api/media')
  return items
}

export function uploadMedia(file) {
  // FormData builds a multipart/form-data body — the format multer expects.
  // Don't set Content-Type yourself: the browser adds it with the correct
  // "boundary" value that separates the parts.
  const form = new FormData()
  form.append('file', file)
  return request('/api/media', { method: 'POST', body: form })
}
