// ------------------------------------------------------------------
// Admin authentication — Supabase Auth.
//
// Signing in is not enough: the API server must also confirm that the
// account's profile has the `admin` role (GET /api/admin/whoami). The server
// repeats that check on every admin request, so nothing here is a security
// boundary — it only decides what to show.
//
// Admin sessions use their own client and storage key, separate from
// customer accounts (see src/state/CustomerAuthContext.jsx).
// ------------------------------------------------------------------

import { adminSupabase, rememberAdmin } from '../../lib/supabase'
import { api } from '../../lib/api'

export class AuthError extends Error {}

const client = () => {
  if (!adminSupabase) throw new AuthError('Sign-in is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.')
  return adminSupabase
}

const friendly = (message = '') => {
  if (/invalid login credentials/i.test(message)) return 'The email or password you entered is incorrect.'
  if (/email not confirmed/i.test(message)) return 'Please confirm your email address first — check your inbox for the link.'
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Please wait a minute and try again.'
  if (/fetch|network/i.test(message)) return 'We could not reach the sign-in service. Check your connection and try again.'
  return message || 'Something went wrong. Please try again.'
}

/** Resolves when the server confirms this session belongs to an administrator. */
async function confirmAdmin(session) {
  await api('/admin/whoami', { token: session.access_token })
  return { user: { id: session.user.id, email: session.user.email, role: 'admin' } }
}

export async function signIn({ email, password, remember }) {
  const sb = client()
  rememberAdmin(remember)
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new AuthError(friendly(error.message))
  try {
    return await confirmAdmin(data.session)
  } catch (err) {
    await sb.auth.signOut({ scope: 'local' })
    throw new AuthError(err.unreachable ? 'The store server could not be reached. Please try again shortly.' : err.message)
  }
}

/** The current admin session, or null. Throws only when the server is unreachable. */
export async function getSession() {
  if (!adminSupabase) return null
  const { data } = await adminSupabase.auth.getSession()
  if (!data.session) return null
  try {
    return await confirmAdmin(data.session)
  } catch (err) {
    if (err.status !== 401 && err.status !== 403) throw err
    await adminSupabase.auth.signOut({ scope: 'local' })
    return null
  }
}

/** A valid access token for API calls; supabase-js refreshes it when needed. */
export async function getToken() {
  const { data } = await client().auth.getSession()
  return data.session?.access_token ?? null
}

/** Calls back when the session ends (signed out, revoked or expired). */
export function onSignedOut(callback) {
  if (!adminSupabase) return () => {}
  const { data } = adminSupabase.auth.onAuthStateChange((event) => event === 'SIGNED_OUT' && callback())
  return () => data.subscription.unsubscribe()
}

export async function signOut() {
  await adminSupabase?.auth.signOut({ scope: 'local' })
}

export async function requestPasswordReset(email) {
  const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/reset-password` })
  // Never reveal whether an address exists; only report genuine failures.
  if (error && /fetch|network|rate limit|too many/i.test(error.message)) throw new AuthError(friendly(error.message))
  return { email }
}

// ---------------------------------------------------------------- password recovery
// The emailed link goes through Supabase, which checks that it is genuine,
// unexpired and unused, then returns here with a short-lived recovery session
// in the URL fragment (or an error). The fragment is removed from the address
// bar at once and never logged. Admin rights are still checked at sign-in.

export const LINK_INVALID = 'This reset link is invalid, has expired or has already been used. Please request a new one.'
let recovery = null

/** Starts the recovery session from the link the user arrived with. Throws AuthError if the link is not usable. */
export function beginPasswordRecovery() {
  // Once per visit: the fragment is consumed on the first call.
  recovery ??= (async () => {
    const sb = client()
    const params = new URLSearchParams(window.location.hash.slice(1))
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')
    if (params.get('error') || params.get('error_code') || params.get('type') !== 'recovery' || !accessToken || !refreshToken) {
      throw new AuthError(LINK_INVALID)
    }
    rememberAdmin(false) // this session lives only in this tab
    const { error } = await sb.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
    if (error) throw new AuthError(/fetch|network/i.test(error.message) ? friendly(error.message) : LINK_INVALID)
  })()
  return recovery
}

/** Saves the new password for the recovering account, then ends the recovery session. */
export async function completePasswordReset(password) {
  const sb = client()
  const { data } = await sb.auth.getSession()
  if (!data.session) throw new AuthError(LINK_INVALID)
  const { error } = await sb.auth.updateUser({ password })
  if (error) {
    if (/different from the old/i.test(error.message)) throw new AuthError('Choose a password you have not used for this account before.')
    if (/weak|at least|characters|pwned/i.test(error.message)) throw new AuthError(`That password is not strong enough: ${error.message}`)
    if (/expired|invalid|jwt|session/i.test(error.message)) throw new AuthError(LINK_INVALID)
    throw new AuthError(friendly(error.message))
  }
  await sb.auth.signOut({ scope: 'local' })
  recovery = null
}
