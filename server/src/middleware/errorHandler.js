import { config } from '../config.js'

// Central error handler — the single place where errors become responses.
//
// Express recognises an error handler by its FOUR parameters
// (err, req, res, next). Keep all four even if `next` is unused,
// otherwise Express treats it as normal middleware.
//
// Errors arrive here when:
//   - a route/middleware calls next(err)
//   - a route throws synchronously
//   - an async route's promise rejects (automatic since Express 5)
//   - built-in middleware fails, e.g. express.json() on invalid JSON (status 400)
export function errorHandler(err, req, res, next) {
  // Known errors carry a status (our HttpError, or Express' own errors).
  // Anything else is an unexpected issue → 500.
  const status = err.status || err.statusCode || 500
  const isServerError = status >= 500

  if (isServerError) {
    // Log the full error for debugging…
    console.error(err)
  }

  res.status(status).json({
    error: {
      // …but never leak internal details of a 500 to the client.
      message: isServerError ? 'Internal server error' : err.message,
      // Extra info for the client, e.g. validation errors per field.
      ...(!isServerError && err.details && { details: err.details }),
      ...(!isServerError && err.code && typeof err.code === 'string' && { code: err.code }),
      // In development it's handy to see the stack trace in the response.
      ...(config.nodeEnv === 'development' && { stack: err.stack }),
    },
  })
}
