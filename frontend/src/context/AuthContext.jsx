import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearToken, getToken, setToken, UNAUTHORIZED_EVENT } from '../api'

const AuthContext = createContext(null)

// status: 'loading' (checking a stored token) | 'authenticated' | 'anonymous' | 'error' (server unreachable)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'anonymous'))
  const [attempt, setAttempt] = useState(0)

  // On page load: a stored token is only a claim. Ask the server who it belongs to.
  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    api('/auth/me')
      .then((data) => {
        if (cancelled) return
        setUser(data.user)
        setStatus('authenticated')
      })
      .catch((err) => {
        if (cancelled) return
        // 401 already cleared the token inside api(); anything else means the server is down
        setStatus(err.status === 401 ? 'anonymous' : 'error')
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  // Any API call that comes back 401 (expired token, deleted user, password changed elsewhere)
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null)
      setStatus('anonymous')
    }
    // Signed out in another tab (only "remember me" tokens live in shared localStorage)
    const onStorage = (e) => {
      if (e.key === 'verdictai-token' && !e.newValue && !getToken()) onUnauthorized()
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const startSession = useCallback((data, remember) => {
    setToken(data.token, remember)
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const login = useCallback(
    async ({ email, password, remember }) =>
      startSession(await api('/auth/login', { method: 'POST', body: { email, password, remember: !!remember } }), !!remember),
    [startSession]
  )

  const register = useCallback(
    async ({ name, email, password }) =>
      startSession(await api('/auth/register', { method: 'POST', body: { name, email, password } }), false),
    [startSession]
  )

  const logout = useCallback(() => {
    clearToken() // JWTs are stateless: signing out = forgetting the token on this device
    setUser(null)
    setStatus('anonymous')
  }, [])

  const updateUser = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), [])
  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({ user, status, login, register, logout, updateUser, retry }),
    [user, status, login, register, logout, updateUser, retry]
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
