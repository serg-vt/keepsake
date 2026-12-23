// AUTHORISATION rules: what a logged-in user is ALLOWED to do.
//
//   authentication = "who are you?"         → middleware/auth.js (sessions)
//   authorisation  = "may you do this?"     → this file
//
// Every permission rule lives here, in small PURE functions: they get the
// user and the album and return true/false. No database, no HTTP, no
// exceptions. That makes them:
//   - easy to read: the whole access policy fits on one screen;
//   - reused everywhere: the album routes, the media routes and the file
//     route all ask the same functions, so they can't disagree;
//   - easy to extend: Stage 7 adds "…or is admin" in ONE place.
//
// These checks run on the SERVER for every request (NFR-2). The frontend
// also hides buttons a user can't use, but only for convenience: anyone
// can send requests with curl, bypassing the UI entirely.
//
// `album` is an album as the albums repository returns it
// ({ owner: { id }, visibility, … }); `user` is req.user.

export const VISIBILITIES = ['public', 'private']

function isOwner(user, album) {
  return album.owner.id === user.id
}

// VIS-3, VIS-4: public albums are visible to every logged-in user,
// private ones only to their owner.
export function canViewAlbum(user, album) {
  return album.visibility === 'public' || isOwner(user, album)
}

// ALB-6: only the owner can change an album or its media: rename, delete,
// change visibility, upload, delete media. (Covers come in Stage 8.)
export function canEditAlbum(user, album) {
  return isOwner(user, album)
}
