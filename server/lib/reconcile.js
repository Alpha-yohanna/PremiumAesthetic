// ------------------------------------------------------------------
// Unfinished payments. A customer who closes the payment page never comes
// back to tell us, and a webhook can get lost, so payments that are still
// pending after an hour are checked with the provider again: paid ones are
// recorded, the rest are closed as failed or cancelled.
//
// Nothing here is final. If money arrives later, the webhook still marks the
// order or booking as paid.
// ------------------------------------------------------------------
import { bookingPayments, verifyBookingPayment } from './bookings.js'
import { orders, verifyOrder } from './orders.js'
import { PROVIDERS, STALE_PAYMENT_MS } from './payments.js'

const GIVE_UP_MS = 7 * 24 * 60 * 60_000

let running = false

export async function settleStalePayments(now = Date.now()) {
  if (running || !Object.values(PROVIDERS).some((p) => p.configured)) return
  running = true
  try {
    const range = [new Date(now - GIVE_UP_MS).toISOString(), new Date(now - STALE_PAYMENT_MS).toISOString()]
    for (const [list, verify] of [
      [orders, verifyOrder],
      [bookingPayments, verifyBookingPayment],
    ]) {
      for (const reference of await list.listUnsettled(...range)) {
        // One at a time, and one failure must not stop the rest.
        await verify(reference).catch((err) => console.error(`[payments] could not check ${reference}: ${err.message}`))
      }
    }
  } finally {
    running = false
  }
}
