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
      return next(new HttpError(400, 'Invalid request body', details))
    }

    req.body = result.data
    next()
  }
}
