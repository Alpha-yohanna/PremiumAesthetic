// Date-range presets used by the dashboard and analytics filters.

export const DAY = 86_400_000

export const RANGE_PRESETS = [
  { id: 'today', label: 'Today', days: 1 },
  { id: '7d', label: 'Last 7 Days', days: 7 },
  { id: '30d', label: 'Last 30 Days', days: 30 },
  { id: '90d', label: 'Last 90 Days', days: 90 },
  { id: 'custom', label: 'Custom Range', days: null },
]

export const startOfDay = (t) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
export const endOfDay = (t) => startOfDay(t) + DAY - 1

export const toInputDate = (t) => {
  const d = new Date(t)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const fromInputDate = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

/**
 * Resolves a filter value to `{ start, end, previous: {start, end}, days, label }`.
 * `previous` is the equally long window immediately before — used for deltas.
 */
export function resolveRange(filter, now = Date.now()) {
  let start
  let end = endOfDay(now)
  if (filter.preset === 'custom' && filter.from && filter.to) {
    start = startOfDay(fromInputDate(filter.from))
    end = endOfDay(fromInputDate(filter.to))
  } else {
    const preset = RANGE_PRESETS.find((p) => p.id === filter.preset) ?? RANGE_PRESETS[2]
    start = startOfDay(now - (preset.days - 1) * DAY)
  }
  const days = Math.max(1, Math.round((end + 1 - start) / DAY))
  const label =
    filter.preset === 'custom' ? 'selected period' : (RANGE_PRESETS.find((p) => p.id === filter.preset)?.label ?? '').toLowerCase()
  return { start, end, days, label, previous: { start: start - days * DAY, end: start - 1 } }
}

export const inRange = (iso, { start, end }) => {
  const t = Date.parse(iso)
  return t >= start && t <= end
}

/** Picks a sensible bucket size for a span so charts never have 300 bars. */
export const bucketFor = (days) => (days <= 1 ? 'hour' : days <= 45 ? 'day' : days <= 200 ? 'week' : 'month')
