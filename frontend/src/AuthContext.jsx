import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

/** Keeps the logged-in user (and token) available to every page. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')))

  // Restore the session after a page refresh.
  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api('/auth/me')
      .then(setUser)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [])

  async function startSession(token) {
    localStorage.setItem('token', token)
    setUser(await api('/auth/me'))
  }

  async function login(email, password) {
    const { access_token } = await api('/auth/login', { method: 'POST', body: { email, password } })
    await startSession(access_token)
  }

  /** Creates the account. If no email check is needed the user is logged in too. Returns the new user. */
  async function register(name, email, password, role) {
    const created = await api('/auth/register', { method: 'POST', body: { name, email, password, role } })
    if (created.email_verified) await login(email, password)
    return created
  }

  async function verifyEmail(email, code) {
    const { access_token } = await api('/auth/verify-email', { method: 'POST', body: { email, code } })
    await startSession(access_token)
  }

  function logout() {
    localStorage.removeItem('token')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, login, register, verifyEmail, logout }}>{children}</AuthContext.Provider>
}
