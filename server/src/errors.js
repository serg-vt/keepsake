// An Error that also carries an HTTP status code.
// Throw it anywhere in a route:  throw new HttpError(404, 'Media not found')
// and the central error handler (middleware/errorHandler.js) turns it
// into a JSON response with the right status.
//
// Optional extras for the client:
//   details — e.g. which form fields failed validation: [{ field, message }]
//   code    — a fixed machine-readable name for errors the client must
//             recognise, e.g. 'EMAIL_NOT_VERIFIED'. Messages are for
//             humans and may change; codes don't.
export class HttpError extends Error {
  constructor(status, message, { details, code } = {}) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.details = details
    this.code = code
  }
}
