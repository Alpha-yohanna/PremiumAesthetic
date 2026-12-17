// Flutterwave V3 for shop orders and treatment bookings, tested through the
// real HTTP routes against SIMULATED Flutterwave and Paystack APIs (no network,
// no real keys, no money). Run with `npm test`.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ADMIN = 'flutterwave-test-admin-token-0123456789'
const HASH = 'simulated-secret-hash'
const KEY = 'FLWSECK_TEST-simulated-X'
// Fake key-shaped strings for the format checks, built at runtime so secret
// scanners do not mistake them for real credentials. NOT real keys.
const HEX = '0123456789abcdef'
const fakeKey = (...parts) => [...parts, 'X'].join('-')
Object.assign(process.env, {
  DATA_DIR: mkdtempSync(join(tmpdir(), 'psa-flw-test-')),
  PORT: '0',
  PUBLIC_SITE_URL: 'https://shop.test',
  SUPABASE_URL: '',
  VITE_SUPABASE_URL: '',
  SUPABASE_SECRET_KEY: '', // always the JSON-file store, whatever .env says
  PAYSTACK_SECRET_KEY: 'sk_test_simulated',
  PAYSTACK_ALLOW_LIVE: 'false',
  FLW_ENV: 'test',
  FLW_SECRET_KEY: KEY,
  FLW_PUBLIC_KEY: 'FLWPUBK_TEST-simulated-X',
  FLW_SECRET_HASH: HASH,
  ALLOW_PLACEHOLDER_PRODUCTS: 'true',
  ADMIN_TOKEN: ADMIN,
})

// ---- simulated providers
const links = new Map() // tx_ref → the request that created the hosted page
const flw = [] // transactions: none exist until the customer attempts a payment
const paystackTx = new Map()
let down = false
let expectedKey = KEY // the secret key the server must be using
let nextId = 1000
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init = {}) => {
  const u = new URL(input)
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  if (u.hostname === 'api.paystack.co') {
    if (u.pathname === '/transaction/initialize') {
      const b = JSON.parse(init.body)
      paystackTx.set(b.reference, { status: 'abandoned', reference: b.reference, amount: b.amount, currency: b.currency, customer: { email: b.email }, metadata: b.metadata, channel: 'card' })
      return json({ status: true, data: { authorization_url: `https://checkout.paystack.com/${b.reference}` } })
    }
    return json({ status: true, data: paystackTx.get(u.pathname.split('/').pop()) })
  }
  if (u.hostname !== 'api.flutterwave.com') return realFetch(input, init)
  assert.equal(init.headers.Authorization, `Bearer ${expectedKey}`)
  if (down) return json({ status: 'error', message: 'Service unavailable' }, 503)
  if (u.pathname === '/v3/payments') {
    const b = JSON.parse(init.body)
    assert.ok(!links.has(b.tx_ref), 'every attempt needs its own tx_ref')
    links.set(b.tx_ref, b)
    return json({ status: 'success', message: 'Hosted Link', data: { link: `https://checkout.flutterwave.com/v3/hosted/pay/${b.tx_ref}` } })
  }
  const byRef = u.pathname === '/v3/transactions/verify_by_reference'
  const t = byRef ? flw.findLast((x) => x.tx_ref === u.searchParams.get('tx_ref')) : flw.find((x) => u.pathname === `/v3/transactions/${x.id}/verify`)
  return t ? json({ status: 'success', data: t }) : json({ status: 'error', message: `No transaction was found for this ${byRef ? 'reference' : 'id'}`, data: null }, byRef ? 404 : 400)
}

/** The customer does something on Flutterwave's page. */
const customerPays = (ref, status = 'successful', wrong = {}) => {
  const b = links.get(ref)
  const t = { id: ++nextId, tx_ref: ref, flw_ref: `FLW-${nextId}`, amount: b.amount, charged_amount: b.amount, currency: b.currency, status, payment_type: 'card', processor_response: status, customer: { email: `ravesb_x_${b.customer.email}` }, meta: b.meta, ...wrong }
  flw.push(t)
  return t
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
  const res = await realFetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.1.0.${++ip}`, ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body && (typeof body === 'string' ? body : JSON.stringify(body)),
  })
  return { status: res.status, body: await res.json() }
}
const post = (path, body, opts) => call(path, { method: 'POST', body, ...opts })
const store = async () => (await call('/api/admin/store', { token: ADMIN })).body
const stock = async () => (await store()).products.find((p) => p.id === 'barrier-repair-moisturiser').stock

const order = async (provider = 'flutterwave') => {
  const r = await post('/api/orders', {
    provider,
    customer: { fullName: 'Ada Test', email: 'ada@example.com', phone: '0803 123 4567' },
    delivery: { state: 'Lagos', city: 'Ikeja', address: '12 Sample Close, Allen Avenue' },
    items: [{ id: 'barrier-repair-moisturiser', qty: 1, price: 1 }],
  })
  assert.equal(r.status, 200, JSON.stringify(r.body))
  return r.body
}
const verifyOrder = async (ref, extra = '') => (await call(`/api/orders/verify?reference=${ref}${extra}`)).body.order

let person = 0
const date = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
const details = (extra) => ({ provider: 'flutterwave', treatmentId: 'hydra-facial', date, timeWindow: 'Morning', fullName: 'Ada Test', email: `p${++person}@example.com`, phone: '0803 123 4567', ...extra })
const book = async (extra) => {
  const r = await post('/api/bookings', details(extra))
  assert.equal(r.status, 200, JSON.stringify(r.body))
  return { ref: r.body.booking.paymentReference, ...r.body }
}
const verifyBooking = async (ref, extra = '') => (await call(`/api/bookings/verify?reference=${ref}${extra}`)).body.booking
const retry = (reference, provider) => post('/api/bookings/pay', { reference, provider })
const webhook = (t, hash = HASH) => post('/api/webhooks/flutterwave', { event: 'charge.completed', data: { id: t.id, tx_ref: t.tx_ref, status: t.status, amount: t.amount, currency: t.currency } }, { headers: hash ? { 'verif-hash': hash } : {} })

// ---------------------------------------------------------------- shop
test('shop: order is priced by the server and sent to the hosted page', async () => {
  const { reference, authorizationUrl } = await order()
  assert.equal(authorizationUrl, `https://checkout.flutterwave.com/v3/hosted/pay/${reference}`)
  const sent = links.get(reference)
  const o = await verifyOrder(reference)
  assert.deepEqual([sent.amount, sent.currency, sent.redirect_url, sent.meta.order_reference], [o.total, 'NGN', 'https://shop.test/checkout/confirmation', reference])
  assert.ok(o.total > 5000)
  assert.deepEqual([o.provider, o.paymentStatus], ['flutterwave', 'pending'])
  assert.notEqual((await order()).reference, reference)
})

test('shop: successful payment is recorded once; stock is deducted once', async () => {
  const before = await stock()
  const { reference } = await order()
  const t = customerPays(reference)
  const results = await Promise.all([verifyOrder(reference, `&transaction_id=${t.id}`), webhook(t), verifyOrder(reference), webhook(t)])
  assert.equal(results[0].paymentStatus, 'successful')
  assert.equal((await webhook(t)).status, 200, 'a duplicate delivery is acknowledged')
  assert.equal(await stock(), before - 1)
  const p = (await store()).payments.find((x) => x.reference === reference)
  assert.deepEqual([p.status, p.provider, p.method], ['success', 'flutterwave', 'Card'])
})

test('shop: a redirect that claims success proves nothing', async () => {
  const { reference } = await order()
  const other = customerPays((await order()).reference)
  assert.equal((await verifyOrder(reference, '&status=successful&transaction_id=99')).paymentStatus, 'pending')
  // Someone else's genuine transaction ID does not pay for this order, nor damage it.
  const o = await verifyOrder(reference, `&transaction_id=${other.id}`)
  assert.deepEqual([o.paymentStatus, o.paymentReview], ['pending', false])
})

test('shop: failed payment, then success on the same page', async () => {
  const { reference } = await order()
  await webhook(customerPays(reference, 'failed'))
  assert.equal((await verifyOrder(reference)).paymentStatus, 'failed')
  await webhook(customerPays(reference))
  assert.equal((await verifyOrder(reference)).paymentStatus, 'successful')
})

test('shop: cancelled payment is not left pending, and a real payment still counts', async () => {
  const { reference } = await order()
  const o = await verifyOrder(reference, '&cancelled=1')
  assert.deepEqual([o.status, o.paymentStatus], ['payment_failed', 'cancelled'])
  assert.equal((await verifyOrder(reference)).paymentStatus, 'cancelled', 'stays cancelled on refresh')
  assert.equal((await store()).payments.find((p) => p.reference === reference).status, 'cancelled')
  // Paid, whatever the address bar says.
  customerPays(reference)
  assert.equal((await verifyOrder(reference, '&cancelled=1')).paymentStatus, 'successful')
})

test('shop: wrong amount, currency, or order is never accepted', async () => {
  for (const wrong of [{ amount: 100 }, { amount: 41499.6 }, { currency: 'USD' }, { meta: { order_reference: 'PSA-OTHER' } }]) {
    const { reference } = await order()
    await webhook(customerPays(reference, 'successful', wrong))
    const o = await verifyOrder(reference)
    assert.deepEqual([o.status, o.paidAt, o.paymentReview], ['payment_failed', null, true], JSON.stringify(wrong))
  }
})

// ---------------------------------------------------------------- bookings
test('booking: successful payment through the webhook alone', async () => {
  const { ref, booking } = await book()
  const sent = links.get(ref)
  assert.deepEqual([sent.amount, sent.redirect_url, sent.meta.booking_id], [58000, 'https://shop.test/book/confirmation', booking.id])
  assert.equal((await webhook(customerPays(ref))).status, 200)
  const s = await store()
  assert.equal(s.bookings.find((b) => b.id === booking.id).paymentStatus, 'paid')
  assert.equal(s.payments.find((p) => p.reference === ref).provider, 'flutterwave')
})

test('booking: failed, cancelled, and retried with a new reference', async () => {
  const { ref } = await book()
  await webhook(customerPays(ref, 'failed'))
  assert.equal((await verifyBooking(ref)).paymentStatus, 'failed')
  const second = (await retry(ref)).body.booking.paymentReference
  assert.ok(links.has(second) && second !== ref, 'the retry stays with Flutterwave')
  assert.equal((await verifyBooking(second, '&cancelled=1')).paymentStatus, 'cancelled')
  assert.equal((await verifyBooking(second)).paymentStatus, 'cancelled')
  const third = (await retry(second, 'flutterwave')).body.booking.paymentReference
  const t = customerPays(third)
  assert.equal((await verifyBooking(third, `&transaction_id=${t.id}`)).paymentStatus, 'paid')
})

test('booking: an unfinished page is offered again instead of a second one', async () => {
  const { ref, authorizationUrl } = await book()
  assert.equal((await retry(ref)).body.authorizationUrl, authorizationUrl)
})

test('booking: switching provider; each attempt is verified with its own', async () => {
  const { ref, booking } = await book()
  const r = (await retry(ref, 'paystack')).body
  const second = r.booking.paymentReference
  assert.match(r.authorizationUrl, /checkout\.paystack\.com/)
  assert.equal((await verifyBooking(second)).paymentProvider, 'paystack')
  paystackTx.get(second).status = 'success'
  assert.equal((await verifyBooking(second)).paymentStatus, 'paid')
  // The old Flutterwave tab was paid as well: kept for a refund, booking untouched.
  await webhook(customerPays(ref))
  const s = await store()
  assert.equal(s.payments.find((p) => p.reference === ref).status, 'review')
  assert.equal(s.bookings.find((b) => b.id === booking.id).paymentReference, second)
})

test('booking: wrong amount, currency or booking is held for review', async () => {
  for (const wrong of [{ amount: 1 }, { currency: 'USD' }, { meta: { booking_id: 'APT-OTHER' } }]) {
    const { ref } = await book()
    customerPays(ref, 'successful', wrong)
    assert.equal((await verifyBooking(ref)).paymentStatus, 'review', JSON.stringify(wrong))
  }
})

// ---------------------------------------------------------------- webhook & outages
test('webhook: wrong, missing or unset hash changes nothing', async () => {
  const { reference } = await order()
  const t = customerPays(reference)
  assert.equal((await webhook(t, 'wrong')).status, 401)
  assert.equal((await webhook(t, null)).status, 401)
  const { CONFIG } = await import('../lib/env.js')
  CONFIG.flutterwave.webhookHash = ''
  assert.equal((await webhook(t, '')).status, 503)
  CONFIG.flutterwave.webhookHash = HASH
  assert.equal((await store()).payments.find((p) => p.reference === reference).status, 'pending')
})

test('webhook: unknown references, other events and bad bodies', async () => {
  const headers = { 'verif-hash': HASH }
  assert.equal((await webhook({ id: 1, tx_ref: 'PSA-NOPE', status: 'successful' })).status, 200)
  assert.equal((await post('/api/webhooks/flutterwave', { event: 'transfer.completed', data: { id: 5 } }, { headers })).status, 200)
  assert.equal((await post('/api/webhooks/flutterwave', '{oops', { headers })).status, 400)
})

test('webhook: a payment still pending at Flutterwave is acknowledged and stays pending', async () => {
  const { ref } = await book()
  const t = customerPays(ref, 'pending')
  assert.equal((await webhook(t)).status, 200)
  assert.equal((await verifyBooking(ref, '&cancelled=1')).paymentStatus, 'pending', 'a transfer in progress is not cancelled')
  t.status = 'successful'
  await webhook(t)
  assert.equal((await verifyBooking(ref)).paymentStatus, 'paid')
})

test('webhook log: one row per event, without customer details; a broken log never blocks a payment', async () => {
  const { db } = await import('../lib/db/index.js')
  const log = (reference) => JSON.parse(readFileSync(join(process.env.DATA_DIR, 'webhook_events.json'), 'utf8')).filter((e) => e.reference === reference)
  const { reference } = await order()
  const t = customerPays(reference)
  down = true
  await webhook(t)
  assert.deepEqual(log(reference).map((e) => [e.outcome, e.attempts]), [['retry', 1]])
  down = false
  await webhook(t)
  await webhook(t)
  const [entry, ...more] = log(reference)
  assert.deepEqual([more.length, entry.outcome, entry.attempts, entry.eventType, entry.transactionId], [0, 'processed', 3, 'charge.completed', String(t.id)])
  assert.doesNotMatch(JSON.stringify(entry), /@/)

  await webhook({ ...t, tx_ref: 'PSA-NOT-OURS' })
  assert.equal(log('PSA-NOT-OURS')[0].outcome, 'ignored')
  await webhook({ ...t, tx_ref: 'PSA-FORGED' }, 'wrong')
  assert.equal(log('PSA-FORGED').length, 0)

  const { record } = db.webhookEvents
  db.webhookEvents.record = async () => { throw new Error('log table missing') }
  const second = (await order()).reference
  assert.equal((await webhook(customerPays(second))).status, 200)
  db.webhookEvents.record = record
  assert.equal((await verifyOrder(second)).paymentStatus, 'successful')
})

test('an outage is never treated as a failed payment', async () => {
  const { reference } = await order()
  const { ref } = await book()
  const t = [customerPays(reference), customerPays(ref)]
  down = true
  assert.equal((await verifyOrder(reference, '&cancelled=1')).paymentStatus, 'pending')
  assert.equal((await verifyBooking(ref, '&cancelled=1')).paymentStatus, 'pending')
  for (const x of t) assert.equal((await webhook(x)).status, 503, 'asks Flutterwave to send it again')
  const failed = await post('/api/bookings', details())
  assert.deepEqual([failed.status, /Service unavailable/.test(failed.body.error)], [502, false])
  down = false
  for (const x of t) assert.equal((await webhook(x)).status, 200)
  assert.equal((await verifyOrder(reference)).paymentStatus, 'successful')
  assert.equal((await verifyBooking(ref)).paymentStatus, 'paid')
})

test('unknown references are rejected', async () => {
  assert.equal((await call('/api/orders/verify?reference=NOPE')).status, 404)
  assert.equal((await call('/api/bookings/verify?reference=NOPE')).status, 404)
})

// ---------------------------------------------------------------- unfinished payments
test('stale payments are settled: abandoned → cancelled, lost webhook → paid, outage → untouched', async () => {
  const { settleStalePayments } = await import('../lib/reconcile.js')
  const closed = (await order()).reference
  const { ref: closedBooking } = await book()
  const { ref: lost } = await book()
  customerPays(lost)
  const statusOf = async (ref) => (await store()).payments.find((p) => p.reference === ref).status
  await settleStalePayments() // all of them are too recent
  assert.equal(await statusOf(lost), 'pending')

  const realNow = Date.now
  Date.now = () => realNow() + 2 * 60 * 60_000
  try {
    down = true
    await settleStalePayments()
    assert.equal(await statusOf(closed), 'pending')
    down = false
    await settleStalePayments()
  } finally {
    down = false
    Date.now = realNow
  }
  assert.deepEqual([await statusOf(closed), await statusOf(closedBooking), await statusOf(lost)], ['cancelled', 'cancelled', 'success'])
})

// ---------------------------------------------------------------- configuration
test('missing, live or mismatched credentials switch Flutterwave off; Paystack is unaffected', async () => {
  const { CONFIG } = await import('../lib/env.js')
  const good = { ...CONFIG.flutterwave }
  const requests = links.size
  for (const bad of [{ secretKey: '' }, { secretKey: 'FLWSECK-live-X' }, { secretKey: 'nonsense' }, { env: 'live' }, { env: 'production' }, { publicKey: 'FLWPUBK-live-X' }]) {
    Object.assign(CONFIG.flutterwave, good, bad)
    const { payments } = (await call('/api/config')).body
    assert.deepEqual(payments.map((p) => [p.id, p.available]), [['paystack', true], ['flutterwave', false]], JSON.stringify(bad))
    const r = await post('/api/bookings', details())
    assert.deepEqual([r.status, r.body.code], [503, 'PAYMENT_NOT_CONFIGURED'])
  }
  assert.match((await book({ provider: undefined })).authorizationUrl, /paystack/)
  Object.assign(CONFIG.flutterwave, good)
  assert.equal(links.size, requests, 'nothing was sent to Flutterwave')
  assert.equal((await post('/api/bookings', details({ provider: 'nope' }))).status, 400)
})

test('live mode: only with live keys, the webhook hash and an https site; test-mode Paystack is then switched off', async () => {
  const { CONFIG } = await import('../lib/env.js')
  const { PROVIDERS } = await import('../lib/payments.js')
  const good = { ...CONFIG.flutterwave }
  const site = CONFIG.publicSiteUrl
  const LIVE = { env: 'live', secretKey: fakeKey('FLWSECK', HEX + HEX), publicKey: fakeKey('FLWPUBK', HEX + HEX), webhookHash: HASH }
  const modes = async () => (await call('/api/config')).body.payments.map((p) => [p.id, p.available, p.mode])
  try {
    for (const [bad, why] of [
      [{ secretKey: KEY }, /not a V3 live secret key/],
      [{ publicKey: 'FLWPUBK_TEST-simulated-X' }, /not a V3 live public key/],
      [{ webhookHash: '' }, /FLW_SECRET_HASH/],
      [{ site: 'http://localhost:5173' }, /PUBLIC_SITE_URL/],
      [{ site: 'http://premiumskin.example.com' }, /PUBLIC_SITE_URL/],
      [{ site: '' }, /PUBLIC_SITE_URL/],
    ]) {
      const { site: s = 'https://premiumskin.example.com', ...keys } = bad
      Object.assign(CONFIG.flutterwave, good, LIVE, keys)
      CONFIG.publicSiteUrl = s
      assert.match(PROVIDERS.flutterwave.problem, why, JSON.stringify(bad))
      assert.deepEqual(await modes(), [['paystack', true, 'test'], ['flutterwave', false, null]], 'nothing live, so test mode carries on')
    }

    Object.assign(CONFIG.flutterwave, good, LIVE)
    CONFIG.publicSiteUrl = 'https://premiumskin.example.com'
    expectedKey = LIVE.secretKey
    assert.equal(PROVIDERS.flutterwave.problem, null)
    // Newer live keys carry a second segment before -X.
    CONFIG.flutterwave.secretKey = fakeKey('FLWSECK', HEX + HEX, '0123456789evt')
    assert.equal(PROVIDERS.flutterwave.problem, null, 'a two-segment live key is accepted')
    for (const k of [fakeKey('FLWSECK_TEST', HEX + HEX), fakeKey('FLWSECK', HEX, ''), fakeKey('FLWSECK', HEX) + ' ']) {
      CONFIG.flutterwave.secretKey = k
      assert.match(PROVIDERS.flutterwave.problem, /not a V3 live secret key/, k)
    }
    CONFIG.flutterwave.secretKey = LIVE.secretKey
    assert.deepEqual(await modes(), [['paystack', false, null], ['flutterwave', true, 'live']])
    const sent = links.size
    const r = await post('/api/bookings', details({ provider: 'paystack' }))
    assert.deepEqual([r.status, r.body.code], [503, 'PAYMENT_NOT_CONFIGURED'], 'a test card cannot pay for a real booking')
    assert.equal((await post('/api/webhooks/paystack', { event: 'charge.success', data: { reference: 'x' } })).status, 404)
    const { ref, authorizationUrl: url } = await book({ provider: 'flutterwave' })
    assert.match(url, /checkout\.flutterwave\.com/)
    assert.match(links.get(ref).redirect_url, /^https:\/\/premiumskin\.example\.com\//)
    assert.equal(links.size, sent + 1)
    const sample = await post('/api/orders', { provider: 'flutterwave', customer: { fullName: 'Ada Test', email: 'ada@example.com', phone: '0803 123 4567' }, delivery: { state: 'Lagos', city: 'Ikeja', address: '12 Sample Close, Allen Avenue' }, items: [{ id: 'barrier-repair-moisturiser', qty: 1 }] })
    assert.equal(sample.body.code, 'PLACEHOLDER_PRODUCT', 'sample products are never sold for real money')
    assert.equal(links.size, sent + 1)
  } finally {
    Object.assign(CONFIG.flutterwave, good)
    CONFIG.publicSiteUrl = site
    expectedKey = KEY
  }
  assert.deepEqual(await modes(), [['paystack', true, 'test'], ['flutterwave', true, 'test']])
})

test('no secret ever reaches the browser', async () => {
  const seen = JSON.stringify([(await call('/api/config')).body, await store()])
  assert.ok(!seen.includes(KEY) && !seen.includes(HASH))
})

test('paystack shop orders work as before, next to Flutterwave', async () => {
  const { reference, authorizationUrl } = await order('paystack')
  assert.match(authorizationUrl, /checkout\.paystack\.com/)
  assert.equal((await verifyOrder(reference)).paymentStatus, 'cancelled')
  paystackTx.get(reference).status = 'success'
  assert.equal((await verifyOrder(reference)).paymentStatus, 'successful')
})
