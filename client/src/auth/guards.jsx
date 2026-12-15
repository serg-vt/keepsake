import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './authContext.js'

// Route guards: layout routes that decide whether their child routes may be
// shown. <Outlet /> renders the matched child route.
//
// Remember NFR-2: these only decide what the UI SHOWS. The real protection
// is on the server (requireAuth / requireAdmin) — someone could always call
// the API directly.

// Only for logged-in users. Guests are sent to /login, and we remember
// where they wanted to go so login can bring them back there.
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p>Loading…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

// Only for admins (use inside RequireAuth).
export function RequireAdmin() {
  const { user } = useAuth()
  if (user?.role !== 'admin') return <p>This page is for admins only.</p>
  return <Outlet />
}

// Only for guests (the login page): logged-in users go to the main page.
export function GuestOnly() {
  const { user, loading } = useAuth()
  if (loading) return <p>Loading…</p>
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}
