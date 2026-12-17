import { formatNaira } from '../../lib/format'

export { formatNaira }

const compact = new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat('en-NG')

/** ₦1.2M / ₦845K — for chart axes and tight spaces. */
export const formatNairaCompact = (n) => `₦${compact.format(n)}`
export const formatNumber = (n) => integer.format(n)

const TZ = 'Africa/Lagos'
const dateFmt = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })
const dateTimeFmt = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TZ })
const shortDate = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', timeZone: TZ })
const monthFmt = new Intl.DateTimeFormat('en-NG', { month: 'short', year: '2-digit', timeZone: TZ })
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : '—')
export const formatDateTime = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '—')
export const formatShortDate = (d) => shortDate.format(new Date(d))
export const formatMonth = (d) => monthFmt.format(new Date(d))

export function timeAgo(iso) {
  const diff = (Date.parse(iso) - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return 'just now'
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return formatDate(iso)
}

export function formatPercent(n, { signed = false } = {}) {
  if (n == null || !Number.isFinite(n)) return '—'
  const v = `${Math.abs(n) >= 10 ? Math.round(n) : n.toFixed(1)}%`
  return signed && n > 0 ? `+${v}` : v
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

/** Creates a URL-safe id from a name, guaranteed unique against `taken`. */
export function uniqueSlug(name, taken) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item'
  let id = base
  let n = 2
  while (taken.has(id)) id = `${base}-${n++}`
  return id
}
