import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'

const AuthContext = createContext(null)
const tokenKey = 'easyserv.token'

export function accountHome(user) {
  if (user?.role === 'admin') return '/admin'
  if (user?.role === 'provider') return '/provider/dashboard'
  return '/account'
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const token = sessionStorage.getItem(tokenKey)
    return { token, user: null, checking: Boolean(token), reason: '' }
  })

  const clear = useCallback((token, reason = '') => {
    if (sessionStorage.getItem(tokenKey) === token) sessionStorage.removeItem(tokenKey)
    setSession(current => current.token === token
      ? { user: null, token: null, checking: false, reason }
      : current)
  }, [])

  useEffect(() => {
    const token = sessionStorage.getItem(tokenKey)
    if (!token) return
    const controller = new AbortController()
    api('/auth/me', { token, signal: controller.signal })
      .then(user => setSession(current => current.token === token ? { ...current, user, checking: false } : current))
      .catch(error => {
        if (error.name !== 'AbortError') clear(token, error.message)
      })
    return () => controller.abort()
  }, [clear])

  const request = useCallback(async (path, options = {}) => {
    try {
      return await api(path, { ...options, token: session.token })
    } catch (error) {
      if (error.status === 401 || error.code === 'account_banned') clear(session.token, error.message)
      throw error
    }
  }, [clear, session.token])

  const signIn = useCallback(async credentials => {
    const { user, token } = await api('/auth/login', { method: 'POST', body: credentials })
    sessionStorage.setItem(tokenKey, token)
    setSession({ token, user, checking: false, reason: '' })
    return user
  }, [])

  const signOut = useCallback(async () => {
    try {
      await request('/auth/logout', { method: 'POST' })
    } catch (error) {
      if (error.status !== 401 && error.code !== 'account_banned') throw error
    } finally {
      clear(session.token)
    }
  }, [clear, request, session.token])

  const updateUser = useCallback(user => setSession(current =>
    current.token && current.user?.id === user.id ? { ...current, user } : current,
  ), [])

  const value = useMemo(() => ({
    user: session.user, checking: session.checking, reason: session.reason, request, signIn, signOut, updateUser,
  }), [session, request, signIn, signOut, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
