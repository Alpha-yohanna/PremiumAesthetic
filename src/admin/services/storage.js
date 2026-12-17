// Namespaced, failure-tolerant wrappers around Web Storage.
// Quota or privacy-mode errors never crash the dashboard.

const PREFIX = 'psa-admin:'

export function readJSON(key, fallback = null, store = localStorage) {
  try {
    const raw = store.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/** Returns false when the browser refused to store the value (e.g. quota exceeded). */
export function writeJSON(key, value, store = localStorage) {
  try {
    store.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key)
    sessionStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

export const STORAGE_KEYS = {
  read: 'read-notifications',
  ui: 'ui',
}
