// ------------------------------------------------------------------
// Appointment availability — shared by the booking page and the server.
//
// ⚠️ NOT YET CONFIGURED: opening hours have not been supplied, so the
// site does NOT show time slots. Customers instead submit a *request*
// (preferred date + time of day) and the team confirms by phone/WhatsApp.
//
// To show real, bookable slots:
//   1. set `configured: true`
//   2. fill in `weeklyHours` with the clinic's real opening hours
//   3. add public holidays / closures to `closedDates`
// The server then offers only free slots and blocks double-booking.
// ------------------------------------------------------------------

export const BOOKING = {
  configured: false,
  timezone: 'Africa/Lagos',
  slotMinutes: 60,
  capacityPerSlot: 1,
  // An unpaid booking keeps its slot this long (also in create_booking() in supabase/migrations).
  unpaidHoldMinutes: 30,
  minNoticeHours: 24,
  maxDaysAhead: 60,
  // 0 = Sunday … 6 = Saturday. null = closed. Example: 1: ['09:00', '17:00']
  weeklyHours: { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
  closedDates: [], // ['2026-12-25', …]
  // Used while `configured` is false.
  requestWindows: ['Morning', 'Afternoon', 'Evening', 'Any time'],
}

/** Does this booking occupy its time slot? */
export function holdsSlot(b, config = BOOKING, now = Date.now()) {
  if (!['requested', 'confirmed'].includes(b.status)) return false
  return ['not_required', 'paid', 'review'].includes(b.paymentStatus) || Date.parse(b.createdAt) > now - config.unpaidHoldMinutes * 60_000
}

const pad = (n) => String(n).padStart(2, '0')
const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Current date/time in the clinic's timezone as { date: 'YYYY-MM-DD', minutes }. */
export function clinicNow(config = BOOKING, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: config.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const weekday = (dateStr) => new Date(`${dateStr}T12:00:00Z`).getUTCDay()

/** Earliest and latest selectable dates (YYYY-MM-DD). */
export function dateRange(config = BOOKING, now = new Date()) {
  const today = clinicNow(config, now).date
  return { min: addDays(today, 1), max: addDays(today, config.maxDaysAhead) }
}

export function isValidDate(dateStr, config = BOOKING, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr ?? '')) return false
  const { min, max } = dateRange(config, now)
  if (dateStr < min || dateStr > max) return false
  if (!config.configured) return true
  return !config.closedDates.includes(dateStr) && Boolean(config.weeklyHours[weekday(dateStr)])
}

/** All slot start times ('HH:MM') for a date, before removing booked ones. */
export function slotsForDate(dateStr, config = BOOKING, now = new Date()) {
  if (!config.configured || !isValidDate(dateStr, config, now)) return []
  const [open, close] = config.weeklyHours[weekday(dateStr)]
  const slots = []
  const nowClinic = clinicNow(config, now)
  const tomorrow = addDays(nowClinic.date, 1)
  for (let t = toMinutes(open); t + config.slotMinutes <= toMinutes(close); t += config.slotMinutes) {
    // Respect minimum notice for slots tomorrow.
    if (dateStr === tomorrow && 24 * 60 - nowClinic.minutes + t < config.minNoticeHours * 60) continue
    slots.push(`${pad(Math.floor(t / 60))}:${pad(t % 60)}`)
  }
  return slots
}
