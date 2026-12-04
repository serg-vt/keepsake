import { HttpError } from '../errors.js'

// Registered AFTER all routes. If a request gets this far, no route
// matched it — so we create a 404 error and pass it to the error handler.
// Calling next(err) (with an argument) tells Express "skip normal
// middleware, jump to the error handlers".
export function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}
