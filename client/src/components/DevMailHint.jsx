// In development, emails land in Mailpit, not in a real inbox. Vite sets
// import.meta.env.DEV to true for `npm run dev` and false in a build, and
// the build leaves this hint out completely.
export function DevMailHint() {
  if (!import.meta.env.DEV) return null
  return (
    <span className="hint">
      {' '}
      (Development: emails arrive in Mailpit at{' '}
      <a href="http://localhost:8025" target="_blank" rel="noreferrer">
        localhost:8025
      </a>
      .)
    </span>
  )
}
