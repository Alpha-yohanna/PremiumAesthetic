// ------------------------------------------------------------------
// Request authentication for the API server.
//
// Customers and administrators sign in with Supabase Auth in the browser.
// The browser sends the Supabase access token as `Authorization: Bearer …`.
// This module verifies that token SERVER-SIDE by asking Supabase who it
// belongs to (GET /auth/v1/user) and reads the user's role from the
// `profiles` table through Supabase's REST API *as that user* — so Row
// Level Security still applies and no service-role key is ever needed.
//
// Roles: 'customer' (default) | 'admin'. Roles can only be changed by an
// existing admin or from the Supabase SQL editor (see supabase/migrations).
//
// The legacy shared ADMIN_TOKEN keeps working for the /admin/console
// so existing deployments are not locked out.
// ------------------------------------------------------------------
import { CONFIG } from './env.js'
import { HttpError, rateLimit, safeEqual } from './http.js'

const CACHE_MS = 60_000
const cache = new Map() // token → { user, role, expires }

export const supabaseConfigured = () => Boolean(CONFIG.supabase.url && CONFIG.supabase.anonKey)

function bearer(req) {
  const header = req.headers.authorization ?? ''
  return header.startsWith('Bearer ') ? header.slice(7).trim() : ''
}

async function supabaseFetch(path, token) {
  const res = await fetch(`${CONFIG.supabase.url}${path}`, {
    headers: { apikey: CONFIG.supabase.anonKey, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8000),
  })
  return res
}

/**
 * Resolves the Supabase user (and role) behind a bearer token.
 * Returns null when there is no token, Supabase is not configured, or the
 * token is invalid/expired. Never throws for bad tokens.
 */
export async function getSession(req) {
  const token = bearer(req)
  // JWTs have three dot-separated parts; anything else (e.g. ADMIN_TOKEN) is not a Supabase session.
  if (!token || token.split('.').length !== 3 || !supabaseConfigured()) return null

  const hit = cache.get(token)
  if (hit && hit.expires > Date.now()) return hit.session

  let session = null
  try {
    const userRes = await supabaseFetch('/auth/v1/user', token)
    if (userRes.ok) {
      const user = await userRes.json()
      let role = 'customer'
      const profRes = await supabaseFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role,full_name`, token)
      if (profRes.ok) {
        const [profile] = await profRes.json()
        if (profile?.role === 'admin') role = 'admin'
      }
      session = {
        token,
        user: {
          id: user.id,
          email: String(user.email ?? '').toLowerCase(),
          emailConfirmed: Boolean(user.email_confirmed_at ?? user.confirmed_at),
        },
        role,
      }
    }
  } catch (err) {
    console.error('[auth] could not verify session with Supabase:', err.message)
    throw new HttpError(503, 'Sign-in could not be verified right now. Please try again shortly.')
  }

  cache.set(token, { session, expires: Date.now() + CACHE_MS })
  if (cache.size > 2000) cache.delete(cache.keys().next().value)
  return session
}

/** Requires a signed-in customer (any role). */
export async function requireUser(req) {
  if (!supabaseConfigured()) throw new HttpError(503, 'Customer accounts are not configured on this server.')
  rateLimit(req, 'account', 60)
  const session = await getSession(req)
  if (!session) throw new HttpError(401, 'Please sign in to continue.')
  return session
}

/**
 * Requires an administrator: either a Supabase user whose profile role is
 * 'admin', or the legacy ADMIN_TOKEN. Called on EVERY admin route.
 */
export async function requireAdmin(req) {
  rateLimit(req, 'admin', 120)
  const token = bearer(req)
  const legacyEnabled = CONFIG.adminToken.length >= 16
  if (!legacyEnabled && !supabaseConfigured()) {
    throw new HttpError(503, 'Admin access is disabled. Configure Supabase admin accounts or set ADMIN_TOKEN (16+ characters).')
  }
  if (legacyEnabled && token && safeEqual(token, CONFIG.adminToken)) return { role: 'admin', via: 'token' }

  const session = await getSession(req)
  if (!session) throw new HttpError(401, 'Please sign in with an administrator account.')
  if (session.role !== 'admin') throw new HttpError(403, 'Your account does not have administrator access.')
  return { ...session, via: 'supabase' }
}

/** Test hook. */
export function _clearAuthCache() {
  cache.clear()
}
