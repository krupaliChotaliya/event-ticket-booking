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

  async function login(email, password) {
    const { access_token } = await api('/auth/login', { method: 'POST', body: { email, password } })
    localStorage.setItem('token', access_token)
    setUser(await api('/auth/me'))
  }

  async function register(name, email, password) {
    await api('/auth/register', { method: 'POST', body: { name, email, password } })
    await login(email, password)
  }

  function logout() {
    localStorage.removeItem('token')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}
