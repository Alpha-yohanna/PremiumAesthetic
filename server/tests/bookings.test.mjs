// Treatment booking payments, tested through the real HTTP routes against a
// SIMULATED Paystack and Supabase Auth (no network, no real keys). Run with `npm test`.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ADMIN = 'booking-test-admin-token-0123456789'
Object.assign(process.env, {
  DATA_DIR: mkdtempSync(join(tmpdir(), 'psa-booking-test-')),
  PORT: '0',
  PUBLIC_SITE_URL: 'https://shop.test',
  SUPABASE_URL: 'https://simulated.supabase.co',
  SUPABASE_ANON_KEY: 'anon-public-key',
  SUPABASE_SECRET_KEY: '', // always the JSON-file store, whatever .env says
  PAYSTACK_SECRET_KEY: 'sk_test_simulated',
  PAYSTACK_ALLOW_LIVE: 'false',
  FLW_SECRET_KEY: '',
  FLUTTERWAVE_SECRET_KEY: '',
  ADMIN_TOKEN: ADMIN,
})

const tx = new Map() // reference → Paystack transaction
let paystackDown = false
const ada = 'header.ada.signature'
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init = {}) => {
  const u = new URL(input)
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  if (u.hostname === 'simulated.supabase.co') {
    if (init.headers.Authorization !== `Bearer ${ada}`) return json({}, 401)
    return json(u.pathname === '/auth/v1/user' ? { id: 'u-ada', email: 'ada@example.com', email_confirmed_at: '2026-01-01T00:00:00Z' } : [{ role: 'customer' }])
  }
  if (u.hostname !== 'api.paystack.co') return realFetch(input, init)
  if (paystackDown) return json({ status: false, message: 'Server error' }, 500)
  if (u.pathname === '/transaction/initialize') {
    const b = JSON.parse(init.body)
    assert.ok(!tx.has(b.reference), 'Paystack refuses a reference that was used before')
    tx.set(b.reference, { status: 'abandoned', reference: b.reference, amount: b.amount, currency: b.currency, customer: { email: b.email }, metadata: b.metadata, callback: b.callback_url, channel: 'card', id: tx.size })
    return json({ status: true, data: { authorization_url: `https://checkout.paystack.com/${b.reference}` } })
  }
  const t = tx.get(decodeURIComponent(u.pathname.split('/').pop()))
  return t ? json({ status: true, data: t }) : json({ status: false, message: 'Transaction reference not found' }, 400)
}

let base
let server
let ip = 0
before(async () => {
  server = (await import('../index.js')).default
  if (!server.listening) await new Promise((r) => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => {
  server.close()
  globalThis.fetch = realFetch
})

const call = async (path, { method = 'GET', body, token, headers } = {}) => {
  // A new address per call, so the rate limiter does not interfere.
  const res = await realFetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++ip}`, ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body && (typeof body === 'string' ? body : JSON.stringify(body)),
  })
  return { status: res.status, body: await res.json() }
}
const date = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
let person = 0
const details = (extra) => ({ treatmentId: 'hydra-facial', date, timeWindow: 'Morning', fullName: 'Ada Test', email: `p${++person}@example.com`, phone: '0803 123 4567', ...extra })
const book = async (extra, opts) => {
  const r = await call('/api/bookings', { method: 'POST', body: details(extra), ...opts })
  assert.equal(r.status, 200, JSON.stringify(r.body))
  return r.body
}
const verify = (ref) => call(`/api/bookings/verify?reference=${ref}`)
const retry = (ref) => call('/api/bookings/pay', { method: 'POST', body: { reference: ref } })
const webhook = (ref, secret = 'sk_test_simulated') => {
  const body = JSON.stringify({ event: 'charge.success', data: { reference: ref } })
  return call('/api/webhooks/paystack', { method: 'POST', body, headers: { 'x-paystack-signature': createHmac('sha512', secret).update(body).digest('hex') } })
}
const admin = (path, opts) => call(`/api/admin${path}`, { token: ADMIN, ...opts })
const store = async () => (await admin('/store')).body

test('a fixed-price treatment is priced by the server and sent to Paystack', async () => {
  const { booking, authorizationUrl } = await book({ price: 1, amount: 1 })
  assert.match(authorizationUrl, /^https:\/\/checkout\.paystack\.com\/PSB-/)
  assert.deepEqual([booking.price, booking.status, booking.paymentStatus], [58000, 'requested', 'pending'])
  const t = tx.get(booking.paymentReference)
  assert.deepEqual([t.amount, t.currency, t.metadata.booking_id], [5_800_000, 'NGN', booking.id])
  assert.equal(t.callback, `https://shop.test/book/confirmation?reference=${booking.paymentReference}`)
})

test('successful payment: paid once, however often it is verified', async () => {
  const { booking } = await book()
  const ref = booking.paymentReference
  tx.get(ref).status = 'success'
  const results = await Promise.all([verify(ref), webhook(ref), verify(ref), webhook(ref)])
  assert.ok(results.every((r) => r.status === 200))
  const first = (await verify(ref)).body.booking
  assert.equal(first.paymentStatus, 'paid')
  assert.equal(first.status, 'requested', 'staff still agree the exact time')
  const again = (await verify(ref)).body.booking // refreshing the page
  assert.equal(again.paidAt, first.paidAt)
  assert.equal((await store()).payments.filter((p) => p.bookingId === booking.id).length, 1)
})

test('returning without paying is "cancelled" and the same transaction is offered again', async () => {
  const { booking, authorizationUrl } = await book()
  assert.equal((await verify(booking.paymentReference)).body.booking.paymentStatus, 'cancelled')
  assert.equal((await retry(booking.paymentReference)).body.authorizationUrl, authorizationUrl)
})

test('a declined payment fails, and the retry uses a new reference', async () => {
  const { booking } = await book()
  const first = booking.paymentReference
  tx.get(first).status = 'failed'
  assert.equal((await verify(first)).body.booking.paymentStatus, 'failed')
  const second = (await retry(first)).body.booking.paymentReference
  assert.notEqual(second, first)
  tx.get(second).status = 'success'
  assert.equal((await verify(second)).body.booking.paymentStatus, 'paid')
  // The old tab reports the booking's real state, and cannot start a third payment.
  assert.equal((await verify(first)).body.booking.paymentStatus, 'paid')
  assert.equal((await retry(first)).body.authorizationUrl, null)
})

test('two successful transactions: the second is flagged for a refund', async () => {
  const { booking } = await book()
  const first = booking.paymentReference
  tx.get(first).status = 'failed'
  const second = (await retry(first)).body.booking.paymentReference
  tx.get(second).status = 'success'
  await webhook(second)
  tx.get(first).status = 'success' // the first tab was retried and went through too
  await webhook(first)
  const { payments, bookings } = await store()
  assert.equal(payments.find((p) => p.reference === second).status, 'success')
  const dup = payments.find((p) => p.reference === first)
  assert.deepEqual([dup.status, /Refund due/.test(dup.note)], ['review', true])
  assert.equal(bookings.find((b) => b.id === booking.id).paymentReference, second)
})

test('submitting the form again continues the same booking, and is refused once paid', async () => {
  const form = details()
  const post = () => call('/api/bookings', { method: 'POST', body: form })
  const a = (await post()).body
  const b = (await post()).body
  assert.deepEqual([b.booking.id, b.authorizationUrl], [a.booking.id, a.authorizationUrl])
  tx.get(a.booking.paymentReference).status = 'success'
  // Paid, but not verified yet: submitting again finds out instead of charging twice.
  const c = (await post()).body
  assert.deepEqual([c.booking.paymentStatus, c.authorizationUrl], ['paid', null])
  const d = await post()
  assert.deepEqual([d.status, d.body.code], [409, 'ALREADY_PAID'])
})

test('wrong amount, currency, customer, booking or reference is held for review, never paid', async () => {
  for (const wrong of [{ amount: 100 }, { currency: 'USD' }, { customer: { email: 'x@y.zz' } }, { metadata: { booking_id: 'APT-OTHER' } }, { reference: 'PSB-OTHER' }]) {
    const { booking } = await book()
    const ref = booking.paymentReference
    Object.assign(tx.get(ref), { status: 'success', ...wrong })
    const { booking: b } = (await verify(ref)).body
    assert.deepEqual([b.paymentStatus, b.paidAt], ['review', null], JSON.stringify(wrong))
    assert.equal((await retry(ref)).body.authorizationUrl, null, 'the customer must not pay again')
  }
})

test('unknown references are rejected', async () => {
  assert.equal((await verify('PSB-NOPE')).status, 404)
  assert.equal((await verify('')).status, 404)
  assert.equal((await retry('PSB-NOPE')).status, 404)
})

test('webhook: forged signatures change nothing; unsettled payments are asked for again', async () => {
  const { booking } = await book()
  const ref = booking.paymentReference
  tx.get(ref).status = 'success'
  assert.equal((await webhook(ref, 'sk_test_attacker')).status, 401)
  assert.equal((await store()).bookings.find((b) => b.id === booking.id).paymentStatus, 'pending')
  paystackDown = true
  assert.equal((await webhook(ref)).status, 503)
  paystackDown = false
  assert.equal((await webhook(ref)).status, 200)
  assert.equal((await store()).bookings.find((b) => b.id === booking.id).paymentStatus, 'paid')
})

test('if Paystack is down the booking is kept and can be paid later', async () => {
  const form = details()
  paystackDown = true
  assert.equal((await call('/api/bookings', { method: 'POST', body: form })).status, 502)
  paystackDown = false
  const { booking, authorizationUrl } = (await call('/api/bookings', { method: 'POST', body: form })).body
  assert.ok(authorizationUrl)
  assert.equal((await store()).bookings.filter((b) => b.email === booking.email || b.email === form.email).length, 1)
})

test('free, "from", per-unit and variable prices stay appointment requests', async () => {
  for (const treatmentId of ['review', 'botox-frown-lines', 'botox-neck-rejuvenation', 'laser-tattoo-removal', 'keloid-shot']) {
    const r = await book({ treatmentId })
    assert.deepEqual([r.authorizationUrl, r.booking.paymentStatus, r.booking.price], [null, 'not_required', null], treatmentId)
  }
})

test('admin: sees booking and payment, and cannot confirm an unpaid booking', async () => {
  const { booking } = await book()
  const set = (status) => admin(`/bookings/${booking.id}`, { method: 'PATCH', body: { status } })
  assert.equal((await set('confirmed')).status, 409)
  tx.get(booking.paymentReference).status = 'success'
  await verify(booking.paymentReference)
  assert.equal((await set('confirmed')).body.booking.status, 'confirmed')
  const s = await store()
  const b = s.bookings.find((x) => x.id === booking.id)
  assert.deepEqual([b.fullName, b.treatmentName, b.price, b.paymentStatus, b.status], ['Ada Test', 'Hydra Facial', 58000, 'paid', 'confirmed'])
  const p = s.payments.find((x) => x.bookingId === booking.id)
  assert.deepEqual([p.status, p.amount, p.method, p.customerName], ['success', 58000, 'Card', 'Ada Test'])
})

test('a payment that arrives after the booking was cancelled is still recorded', async () => {
  const { booking } = await book()
  await admin(`/bookings/${booking.id}`, { method: 'PATCH', body: { status: 'cancelled' } })
  assert.equal((await retry(booking.paymentReference)).status, 409)
  tx.get(booking.paymentReference).status = 'success'
  const { booking: b } = (await verify(booking.paymentReference)).body
  assert.deepEqual([b.status, b.paymentStatus], ['cancelled', 'paid'])
})

test('customers see their own bookings only, without staff or contact data', async () => {
  const mine = (await book({ email: 'someone@example.com' }, { token: ada })).booking
  const guest = (await book({ email: 'ada@example.com' })).booking
  await book()
  const r = await call('/api/account/bookings', { token: ada })
  assert.deepEqual(r.body.bookings.map((b) => b.id).sort(), [mine.id, guest.id].sort())
  assert.ok(!/@|phone|notes/.test(JSON.stringify(r.body)))
  assert.equal((await call('/api/account/bookings')).status, 401)
})

test('a live key is refused until it is explicitly allowed', async () => {
  const { CONFIG } = await import('../lib/env.js')
  CONFIG.paystack.secretKey = 'sk_live_simulated'
  const r = await book()
  assert.deepEqual([r.authorizationUrl, r.booking.paymentStatus], [null, 'not_required'])
  CONFIG.paystack.secretKey = 'sk_test_simulated'
})
