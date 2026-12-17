import { randomBytes } from 'node:crypto'
import { BOOKING, clinicNow, isValidDate, slotsForDate } from '../../src/shared/booking.js'
import { normalisePhone, validateCustomer } from '../../src/shared/validation.js'
import { onlinePrice, SERVICE_BY_ID, serviceTitle } from '../../src/data/services.js'
import { db } from './db/index.js'
import { HttpError } from './http.js'
import { notify } from './notify.js'
import { outcomeOf, paymentRecord, provider, PROVIDERS } from './payments.js'

export const bookings = db.bookings
export const bookingPayments = db.bookingPayments
export const BOOKING_STATUSES = ['requested', 'confirmed', 'completed', 'cancelled', 'no_show']

/** Used when the customer did not choose: Paystack first, as before. */
const defaultProvider = () => Object.values(PROVIDERS).find((p) => p.configured)?.id ?? null
const UNPAID = ['pending', 'failed', 'cancelled']

const newReference = () => `PSB-${Date.now().toString(36).toUpperCase()}-${randomBytes(5).toString('hex').toUpperCase()}`

/** Customer-safe view: no contact details or notes. */
export const publicBooking = (b) => ({
  id: b.id,
  status: b.status,
  treatmentName: b.treatmentName,
  date: b.date,
  time: b.time,
  timeWindow: b.timeWindow,
  firstName: b.fullName.split(' ')[0],
  price: b.price,
  paymentStatus: b.paymentStatus,
  paymentReference: b.paymentReference,
  paidAt: b.paidAt,
  createdAt: b.createdAt,
})

export async function availability(date) {
  if (!BOOKING.configured) return { configured: false, slots: [] }
  if (!isValidDate(date)) return { configured: true, slots: [] }
  const taken = new Map()
  for (const b of await bookings.activeOn(date)) {
    taken.set(b.time, (taken.get(b.time) ?? 0) + 1)
  }
  return {
    configured: true,
    slots: slotsForDate(date).map((time) => ({ time, available: (taken.get(time) ?? 0) < BOOKING.capacityPerSlot })),
  }
}

/**
 * Saves a booking. Fixed-price treatments are paid online when a payment
 * provider is configured, and the result then carries the `authorizationUrl` to
 * send the customer to. Everything else stays an appointment request.
 */
export async function createBooking(body, siteUrl, user = null) {
  const errors = validateCustomer(body)
  const service = SERVICE_BY_ID[body.treatmentId]
  if (!service) errors.treatmentId = 'Please choose a treatment.'
  if (!isValidDate(body.date)) errors.date = 'Please choose an available date.'
  if (BOOKING.configured) {
    if (!slotsForDate(body.date).includes(body.time)) errors.time = 'Please choose an available time.'
  } else if (!BOOKING.requestWindows.includes(body.timeWindow)) {
    errors.timeWindow = 'Please choose a preferred time of day.'
  }
  const notes = String(body.notes ?? '').trim()
  if (notes.length > 1000) errors.notes = 'Please keep notes under 1000 characters.'
  if (Object.keys(errors).length) throw new HttpError(422, 'Please check your details.', { fields: errors })

  // The price comes from the server's own list; anything the browser sends is ignored.
  const price = onlinePrice(service)
  const providerId = body.provider ?? defaultProvider()
  const payable = price != null && providerId != null
  if (payable) provider(providerId) // unknown or unavailable: refuse before anything is saved

  const booking = {
    id: `APT-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`,
    // Supabase user id when the customer was signed in (server-verified).
    userId: user?.id ?? null,
    status: 'requested',
    treatmentId: service.id,
    treatmentName: serviceTitle(service),
    date: body.date,
    time: BOOKING.configured ? body.time : null,
    timeWindow: BOOKING.configured ? null : body.timeWindow,
    fullName: body.fullName.trim(),
    email: body.email.trim().toLowerCase(),
    phone: normalisePhone(body.phone),
    notes: notes || null,
    price,
    paymentStatus: payable ? 'pending' : 'not_required',
    paymentReference: null,
    paidAt: null,
    createdAt: new Date().toISOString(),
  }

  if (payable) {
    // Sending the form again after leaving the payment page continues the same booking
    // instead of creating, and possibly paying for, a second one.
    const same = (await bookings.findSame(booking)).filter((b) => b.time === booking.time && b.timeWindow === booking.timeWindow)
    if (same.some((b) => ['paid', 'review'].includes(b.paymentStatus))) {
      throw new HttpError(409, 'You have already paid for this treatment on this date. Contact us if you would like to change it.', { code: 'ALREADY_PAID' })
    }
    const unpaid = same.find((b) => UNPAID.includes(b.paymentStatus) && b.price === price)
    if (unpaid) {
      const updated = await bookings.updateDetails(unpaid.id, { fullName: booking.fullName, notes: booking.notes })
      return startPayment(updated, siteUrl, providerId)
    }
  }

  const saved = await bookings.create(booking, BOOKING.capacityPerSlot)
  if (!saved) throw new HttpError(409, 'That time has just been taken. Please choose another.')
  if (payable) return startPayment(booking, siteUrl, providerId)
  notify('booking.requested', booking)
  return { booking, authorizationUrl: null }
}

/** Sends the customer to the provider for an unpaid booking, or reports that it is already paid. */
async function startPayment(booking, siteUrl, providerId) {
  const p = provider(providerId)

  const previous = booking.paymentReference && (await bookingPayments.get(booking.paymentReference))
  if (previous && PROVIDERS[previous.provider].configured) {
    // Ask the provider first: the earlier attempt may have gone through after all.
    const current = await verifyBookingPayment(previous.reference)
    if (!UNPAID.includes(current.booking.paymentStatus)) return { booking: current.booking, authorizationUrl: null }
    const { status, authorizationUrl, createdAt } = current.attempt
    // Continuing an unfinished transaction means two open tabs cannot both be charged.
    const resumable = status === 'pending' || (status === 'cancelled' && p.resumeCancelled)
    if (previous.provider === providerId && resumable && authorizationUrl && Date.now() - Date.parse(createdAt) < p.resumeMs) {
      return { booking: current.booking, authorizationUrl }
    }
  }

  const reference = newReference()
  const callbackUrl = `${siteUrl}/book/confirmation?reference=${encodeURIComponent(reference)}`
  const { authorizationUrl } = await p.initialize(
    {
      reference,
      total: booking.price,
      customer: { fullName: booking.fullName, email: booking.email, phone: booking.phone },
      metadata: { booking_id: booking.id },
    },
    { callbackUrl, cancelUrl: `${callbackUrl}&cancelled=1` },
  )
  // Recorded before the customer is given the link, so every payment can be traced.
  const added = await bookingPayments.add({ bookingId: booking.id, reference, provider: providerId, authorizationUrl })
  const updated = await bookings.get(booking.id)
  return { booking: updated, authorizationUrl: added ? authorizationUrl : null }
}

/** "Try payment again" from the confirmation page or the customer's account. */
export async function retryBookingPayment(reference, siteUrl, chosen) {
  const attempt = await bookingPayments.get(String(reference ?? ''))
  const booking = attempt && (await bookings.get(attempt.bookingId))
  if (!booking) throw new HttpError(404, 'Booking not found.')
  if (booking.status === 'cancelled') throw new HttpError(409, 'This booking has been cancelled. Please make a new one.')
  if (UNPAID.includes(booking.paymentStatus) && booking.date < clinicNow().date) {
    throw new HttpError(409, 'The date of this booking has passed. Please make a new booking.')
  }
  // The customer may switch provider; otherwise keep the one used before.
  const providerId = chosen ?? (PROVIDERS[attempt.provider].configured ? attempt.provider : defaultProvider())
  if (!providerId) throw new HttpError(503, 'Online payment is not available yet.', { code: 'PAYMENT_NOT_CONFIGURED' })
  return startPayment(booking, siteUrl, providerId)
}

/** What a successful transaction must match before the booking counts as paid. */
function mismatch(result, attempt, booking) {
  if (result.reference !== attempt.reference) return 'reference'
  if (result.currency !== attempt.currency) return 'currency'
  if (result.amount !== attempt.amount) return 'amount'
  if (result.email !== undefined && result.email !== booking.email) return 'customer'
  if (result.metadata !== undefined && result.metadata?.booking_id !== booking.id) return 'booking'
  return null
}

/**
 * Asks the attempt's own provider for the real state of a transaction and
 * updates the booking. Idempotent: safe to call from the confirmation page AND
 * the webhook. Options as for verifyOrder().
 */
export async function verifyBookingPayment(reference, { transactionId, abandoned, mustAnswer } = {}) {
  const load = async () => {
    const attempt = await bookingPayments.get(reference)
    const booking = attempt && (await bookings.get(attempt.bookingId))
    if (!booking) throw new HttpError(404, 'Booking not found.')
    return { attempt, booking }
  }
  const before = await load()
  const { attempt, booking } = before
  if (!UNPAID.includes(attempt.status)) return before

  const result = await provider(attempt.provider).verify(reference, { transactionId })
  const status = outcomeOf(result, { abandoned, startedAt: attempt.createdAt })
  if (status === 'success') {
    const wrong = mismatch(result, attempt, booking)
    if (wrong) {
      console.error(`[bookings] ${wrong} mismatch for ${reference}`, result)
      await bookingPayments.setStatus(reference, { status: 'review', note: `The ${wrong} does not match this booking. Check it in ${PROVIDERS[attempt.provider].label}.`, payment: result.raw })
    } else {
      const outcome = await bookingPayments.markPaid(reference, result.raw, BOOKING.capacityPerSlot)
      if (outcome === 'duplicate') console.error(`[bookings] ${booking.id} was paid twice; ${reference} needs a refund`)
      if (outcome === 'paid') notify('booking.paid', booking)
    }
    return load()
  }

  if (status === 'unverified') {
    if (mustAnswer) throw new HttpError(503, 'Not verified yet.')
    return before
  }
  if (status === attempt.status) return before
  const note = result.raw.gateway_response ?? result.raw.processor_response ?? null
  await bookingPayments.setStatus(reference, { status, note: note && String(note).slice(0, 300), payment: status === 'pending' ? null : paymentRecord(result) })
  return load()
}

export async function adminSetBookingStatus(id, status) {
  if (!BOOKING_STATUSES.includes(status)) throw new HttpError(422, 'Invalid status.')
  const booking = await bookings.get(id)
  if (!booking) throw new HttpError(404, 'Booking not found.')
  if (UNPAID.includes(booking.paymentStatus) && !['requested', 'cancelled'].includes(status)) {
    throw new HttpError(409, 'This booking has not been paid, so it can only be cancelled.')
  }
  const updated = await bookings.setStatus(id, status)
  notify('booking.status', updated)
  return updated
}
