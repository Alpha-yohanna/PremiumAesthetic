// Supabase browser clients for customer & admin sign-in.
//
// Only the PUBLIC values belong here (they are safe in the browser; Row
// Level Security protects the data). Never put a service-role key in any
// VITE_ variable — everything prefixed VITE_ is shipped to visitors.
//
//   VITE_SUPABASE_URL=https://<project>.supabase.co
//   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…   (or legacy VITE_SUPABASE_ANON_KEY)
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && anonKey)

export const supabase = supabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Email links for /admin pages belong to the admin session (see
        // src/admin/services/authService.js), so this client leaves them alone.
        detectSessionInUrl: (url, params) =>
          !url.pathname.startsWith('/admin') && Boolean(params.access_token || params.error || params.error_description || params.error_code),
        storageKey: 'psa-customer-auth',
      },
    })
  : null

// ---------------------------------------------------------------- admin dashboard
// A separate session, so signing in to /admin does not sign you in to the
// shop. Kept in localStorage only when "Keep me signed in" was ticked;
// otherwise it lasts until the tab closes.
const REMEMBER_KEY = 'psa-admin-remember'
const attempt = (fn) => {
  try {
    return fn()
  } catch {
    return null // storage blocked (private mode): the session simply won't persist
  }
}
const adminStorage = {
  getItem: (k) => attempt(() => sessionStorage.getItem(k) ?? localStorage.getItem(k)),
  setItem: (k, v) =>
    attempt(() => {
      const remember = localStorage.getItem(REMEMBER_KEY) === '1'
      ;(remember ? localStorage : sessionStorage).setItem(k, v)
      ;(remember ? sessionStorage : localStorage).removeItem(k)
    }),
  removeItem: (k) =>
    attempt(() => {
      localStorage.removeItem(k)
      sessionStorage.removeItem(k)
    }),
}

/** Call before signing in. */
export const rememberAdmin = (remember) => attempt(() => localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0'))

export const adminSupabase = supabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'psa-admin-auth', storage: adminStorage },
    })
  : null
