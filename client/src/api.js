// Small helpers for talking to our backend.
// Keeping fetch calls in one place means components stay simple.
//
// Cookies: the browser sends our session cookie with every same-origin
// request automatically (the Vite proxy makes /api same-origin), so no
// code here deals with tokens at all — and JavaScript couldn't read the
// HttpOnly cookie anyway.

// Fired when the server says "not logged in" (401). AuthContext listens
// and shows the login page — e.g. when a session expires mid-use.
export const UNAUTHORIZED_EVENT = 'keepsake:unauthorized'

async function request(url, options = {}) {
  const res = await fetch(url, options)

  // 204 No Content has no body to parse.
  const body = res.status === 204 ? null : await res.json().catch(() => null)

  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))

    // Our server always answers errors as { error: { message, details?, code? } }.
    const error = new Error(body?.error?.message || `HTTP ${res.status}`)
    error.status = res.status
    error.details = body?.error?.details
    error.code = body?.error?.code // e.g. 'EMAIL_NOT_VERIFIED'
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

// The validation message for one form field, if the server sent one.
export function fieldError(error, field) {
  return error?.details?.find((detail) => detail.field === field)?.message
}

// ---- Auth ----

export function getMe() {
  return request('/api/auth/me')
}

export function login(email, password) {
  return sendJson('/api/auth/login', 'POST', { email, password })
}

export function logout() {
  return request('/api/auth/logout', { method: 'POST' })
}

export function register(fields) {
  return sendJson('/api/auth/register', 'POST', fields)
}

export function verifyEmail(token) {
  return sendJson('/api/auth/verify-email', 'POST', { token })
}

export function resendVerificationEmail(email) {
  return sendJson('/api/auth/verify-email/resend', 'POST', { email })
}

export function requestPasswordReset(email) {
  return sendJson('/api/auth/password-reset/request', 'POST', { email })
}

export function checkPasswordReset(token) {
  return sendJson('/api/auth/password-reset/check', 'POST', { token })
}

export function resetPassword(token, password) {
  return sendJson('/api/auth/password-reset', 'POST', { token, password })
}

// ---- Own account (settings) ----

// displayName: a string, or null / '' to clear it. Answers with the updated "me".
export function updateProfile(displayName) {
  return sendJson('/api/account', 'PATCH', { displayName })
}

export function deleteAccount(password) {
  return sendJson('/api/account/delete', 'POST', { password })
}

export function checkInvite(invite) {
  return sendJson('/api/invites/check', 'POST', { invite })
}

// ---- Admin ----

export function createInvite() {
  return request('/api/admin/invites', { method: 'POST' })
}

export async function listInvites() {
  const { items } = await request('/api/admin/invites')
  return items
}

export function revokeInvite(inviteId) {
  return request(`/api/admin/invites/${inviteId}/revoke`, { method: 'POST' })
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

// changes: { name } and/or { visibility: 'public' | 'private' }
export function updateAlbum(albumId, changes) {
  return sendJson(`/api/albums/${albumId}`, 'PATCH', changes)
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
