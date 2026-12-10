// An Error that also carries an HTTP status code.
// Throw it anywhere in a route:  throw new HttpError(404, 'Media not found')
// and the central error handler (middleware/errorHandler.js) turns it
// into a JSON response with the right status.
//
// `details` is optional extra info for the client, e.g. which form fields
// failed validation.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.details = details
  }
}
