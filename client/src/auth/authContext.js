import { createContext, useContext } from 'react'

// Who is logged in? Many components need to know (header, route guards,
// pages). Passing `user` down through every component as a prop would be
// tedious, so React's Context makes it available anywhere below
// <AuthProvider> (see AuthProvider.jsx) via the useAuth() hook.
//
// This file holds only non-component code. Keeping components in their own
// files lets Vite's "fast refresh" update them instantly while you edit.

export const AuthContext = createContext(null)

// { user, loading, login, logout, updateProfile, deleteAccount }
//   user: undefined = still asking the server, null = logged out, object = user
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth() must be used inside <AuthProvider>')
  return context
}

// What to call a user in the UI (USR-4).
export function nameOf(user) {
  return user.displayName || user.username
}
