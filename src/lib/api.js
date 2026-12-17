// Thin fetch wrapper for the Premium Skin API (/api, proxied by Vite in dev).
// Only when the API runs on a different domain from the site, set
// VITE_API_BASE_URL=https://api.example.com and list the site in CORS_ORIGINS.
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, message, data = {}) {
    super(message)
    this.status = status
    this.code = data.code ?? null
    this.fields = data.fields ?? null
    this.data = data
  }
  /** True when the API could not be reached at all (e.g. static hosting, offline). */
  get unreachable() {
    return this.status === 0 || this.status === 404 || this.status === 502 || this.status === 504
  }
}

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(0, 'We could not connect. Please check your internet connection and try again.')
  }
  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json().catch(() => ({})) : {}
  if (!res.ok || !isJson) {
    // A non-JSON 200 means the SPA fallback answered: there is no API on this host.
    const status = res.ok ? 404 : res.status
    throw new ApiError(status, data.error ?? 'Something went wrong. Please try again.', data)
  }
  return data
}
