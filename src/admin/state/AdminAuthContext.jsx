import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'
import * as auth from '../services/authService'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    auth
      .getSession()
      .then((s) => {
        if (!active) return
        setSession(s)
        setStatus('ready')
      })
      .catch(() => active && setStatus('error'))
    const unsubscribe = auth.onSignedOut(() => setSession(null))
    return () => {
      active = false
      unsubscribe()
    }
  }, [attempt])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const signIn = useCallback(async (credentials) => {
    const s = await auth.signIn(credentials)
    setSession(s)
    setStatus('ready')
    return s
  }, [])

  const signOut = useCallback(async () => {
    await auth.signOut()
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({ session, status, retry, user: session?.user ?? null, isAuthenticated: Boolean(session), signIn, signOut, requestPasswordReset: auth.requestPasswordReset }),
    [session, status, retry, signIn, signOut],
  )
  return <AdminAuthContext value={value}>{children}</AdminAuthContext>
}

export function useAdminAuth() {
  return use(AdminAuthContext)
}
