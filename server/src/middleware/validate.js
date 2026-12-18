import { HttpError } from '../errors.js'

// Rule #1 of backend development: never trust what the client sends.
//
// validateBody(schema) returns a middleware that checks req.body against a
// zod schema BEFORE the route runs:
//   - invalid → 400 with a list of what's wrong, the route never runs
//   - valid   → req.body is replaced with the CLEANED data (trimmed strings,
//               unknown fields removed), so the route can trust it.
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }))
      return next(new HttpError(400, 'Invalid request body', { details }))
    }

    req.body = result.data
    next()
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// For router.param(): runs whenever a route has that parameter, e.g.
//   albumsRouter.param('albumId', validateUuidParam)
//
// Our ids are UUIDs. PostgreSQL rejects anything else with an error
// ("invalid input syntax for type uuid"), which would become a 500.
// An id that isn't even a UUID can't belong to anything, so it's a 404.
export function validateUuidParam(req, res, next, value, name) {
  if (!UUID_PATTERN.test(value)) {
    return next(new HttpError(404, `Not found: invalid ${name} "${value}"`))
  }
  next()
}
