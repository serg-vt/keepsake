import { Link, NavLink, Route, Routes } from 'react-router'
import { nameOf, useAuth } from './auth/authContext.js'
import { GuestOnly, RequireAdmin, RequireAuth } from './auth/guards.jsx'
import { AdminPage } from './pages/AdminPage.jsx'
import { AlbumPage } from './pages/AlbumPage.jsx'
import { AlbumsPage } from './pages/AlbumsPage.jsx'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { RegisterPage } from './pages/RegisterPage.jsx'
import { SettingsPage } from './pages/SettingsPage.jsx'
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx'
import { VerifyEmailPage } from './pages/VerifyEmailPage.jsx'

function App() {
  return (
    <main className="app">
      <Header />

      {/* Each <Route> maps a URL pattern to a page component. Routes nested
          inside a guard route are only shown if the guard allows it. */}
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Handles logged-in visitors itself (shows a "log out first" message). */}
        <Route path="/register" element={<RegisterPage />} />

        {/* Open to everyone: links from emails may be opened anywhere. */}
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<RequireAuth />}>
          <Route path="/" element={<AlbumsPage />} />
          <Route path="/albums/:albumId" element={<AlbumPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>

        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </main>
  )
}

function Header() {
  const { user, logout } = useAuth()

  return (
    <header>
      <h1>
        <Link to="/">Keepsake</Link>
      </h1>
      {user && (
        <nav>
          <NavLink to="/" end>
            Albums
          </NavLink>
          {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          <NavLink to="/settings" className="user-name" title={`@${user.username} · Settings`}>
            {nameOf(user)}
          </NavLink>
          <button onClick={logout}>Log out</button>
        </nav>
      )}
    </header>
  )
}

export default App
