import { useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import { AuthContext } from './authContext.js'

// Provides the logged-in user to the whole app (see authContext.js).
export function AuthProvider({ children }) {
  // undefined = still asking the server; null = logged out; object = user
  const [user, setUser] = useState(undefined)

  // On app start, ask the server who we are. The session cookie is sent
  // automatically; a 401 simply means "not logged in".
  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      .catch(() => setUser(null))
  }, [])

  // Any API call answered with 401 (e.g. the session expired) → logged out.
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener(api.UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(api.UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    setUser(await api.login(email, password))
  }, [])

  const logout = useCallback(async () => {
    await api.logout()
    setUser(null)
  }, [])

  // Settings: the server answers with the updated user, so the header
  // shows the new name at once.
  const updateProfile = useCallback(async (displayName) => {
    setUser(await api.updateProfile(displayName))
  }, [])

  // The server ended the session along with the account.
  const deleteAccount = useCallback(async (password) => {
    await api.deleteAccount(password)
    setUser(null)
  }, [])

  // useMemo: only create a new value object when something changed, so
  // components using the context don't re-render for nothing.
  const value = useMemo(
    () => ({ user, loading: user === undefined, login, logout, updateProfile, deleteAccount }),
    [user, login, logout, updateProfile, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
