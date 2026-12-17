import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, supabaseConfigured } from '../lib/supabase'

/**
 * Customer accounts, backed by Supabase Auth.
 *
 * - The session lives in Supabase's client storage (key `psa-customer-auth`),
 *   separate from the admin demo dashboard.
 * - `profile` comes from `public.profiles` (RLS: own row only). `role` is
 *   informational in the UI; the API server re-checks it on every request.
 * - When Supabase is not configured, `configured` is false and the account
 *   pages explain that sign-in is unavailable — nothing is simulated.
 */
const CustomerAuthContext = createContext(null)

const friendly = (error) => {
  const msg = error?.message ?? 'Something went wrong. Please try again.'
  if (/invalid login credentials/i.test(msg)) return 'The email or password you entered is incorrect.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email address first — check your inbox for the link we sent.'
  if (/already registered|already exists/i.test(msg)) return 'An account with this email already exists. Try signing in instead.'
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.'
  if (/password should be/i.test(msg)) return msg
  if (/fetch|network/i.test(msg)) return 'We could not reach the sign-in service. Check your connection and try again.'
  return msg
}

function guard() {
  if (!supabaseConfigured) throw new Error('Customer accounts are not available yet.')
}

export function CustomerAuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(supabaseConfigured)

  const loadProfile = useCallback(async (user) => {
    if (!user) return setProfile(null)
    const { data } = await supabase.from('profiles').select('full_name, phone, role, created_at').eq('id', user.id).maybeSingle()
    setProfile(data ?? { full_name: user.user_metadata?.full_name ?? null, phone: null, role: 'customer' })
  }, [])

  useEffect(() => {
    if (!supabaseConfigured) return
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadProfile(data.session?.user)
      if (active) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      // Defer the profile query out of the auth callback (Supabase recommendation).
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'SIGNED_OUT') setTimeout(() => loadProfile(next?.user), 0)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signUp = useCallback(async ({ fullName, email, phone, password }) => {
    guard()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim(), phone: phone?.trim() || null }, emailRedirectTo: `${window.location.origin}/account` },
    })
    if (error) throw new Error(friendly(error))
    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && data.user.identities?.length === 0) throw new Error(friendly({ message: 'already registered' }))
    return { needsConfirmation: !data.session }
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    guard()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error(friendly(error))
  }, [])

  const signOut = useCallback(async () => {
    if (!supabaseConfigured) return
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  const requestPasswordReset = useCallback(async (email) => {
    guard()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/account/reset-password` })
    if (error && !/rate limit/i.test(error.message)) throw new Error(friendly(error))
  }, [])

  const updatePassword = useCallback(async (password) => {
    guard()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw new Error(friendly(error))
  }, [])

  const updateProfile = useCallback(
    async ({ fullName, phone }) => {
      guard()
      const user = session?.user
      if (!user) throw new Error('Please sign in again.')
      // Only name and phone are sent — the role column is never writable from here.
      const { error } = await supabase.from('profiles').update({ full_name: fullName.trim(), phone: phone?.trim() || null }).eq('id', user.id)
      if (error) throw new Error(friendly(error))
      await supabase.auth.updateUser({ data: { full_name: fullName.trim() } })
      await loadProfile(user)
    },
    [session, loadProfile],
  )

  const value = useMemo(() => {
    const user = session?.user ?? null
    const name = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
    return {
      configured: supabaseConfigured,
      loading,
      session,
      user,
      profile,
      displayName: name,
      firstName: name.split(' ')[0],
      isSignedIn: Boolean(user),
      isAdmin: profile?.role === 'admin',
      accessToken: session?.access_token ?? null,
      signUp,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
    }
  }, [session, profile, loading, signUp, signIn, signOut, requestPasswordReset, updatePassword, updateProfile])

  return <CustomerAuthContext value={value}>{children}</CustomerAuthContext>
}

export function useCustomerAuth() {
  return use(CustomerAuthContext)
}
