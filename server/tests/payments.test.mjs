// Server-side order & payment logic, tested against a SIMULATED Paystack API
// (no network, no real keys). Run with `npm test`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Isolated data directory so tests never touch real orders.
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'psa-test-'))
process.env.SUPABASE_SECRET_KEY = '' // always the JSON-file store, whatever .env says
process.env.PAYSTACK_SECRET_KEY = 'sk_test_simulated'
process.env.PAYSTACK_ALLOW_LIVE = 'false' // whatever .env says
process.env.ALLOW_PLACEHOLDER_PRODUCTS = 'true'

// ---- simulated Paystack
const tx = new Map() // reference → { status, amount (kobo), currency }
const calls = []
globalThis.fetch = async (url, init = {}) => {
  calls.push(url)
  const u = new URL(url)
  assert.equal(u.hostname, 'api.paystack.co')
  assert.equal(init.headers.Authorization, 'Bearer sk_test_simulated')
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  if (u.pathname === '/transaction/initialize') {
    const body = JSON.parse(init.body)
    tx.set(body.reference, { status: 'abandoned', amount: body.amount, currency: body.currency })
    return json({ status: true, data: { authorization_url: `https://checkout.paystack.com/${body.reference}`, reference: body.reference, initBody: body } })
  }
  const m = u.pathname.match(/^\/transaction\/verify\/(.+)$/)
  if (m) {
    const t = tx.get(decodeURIComponent(m[1]))
    if (!t) return json({ status: false, message: 'Transaction reference not found' }, 400)
    return json({ status: true, data: { status: t.status, amount: t.amount, currency: t.currency, reference: m[1], gateway_response: 'sim', channel: 'card', paid_at: new Date().toISOString(), id: 1 } })
  }
  return json({ status: false }, 404)
}

const { createCheckout, verifyOrder, orders, adminSetOrderStatus } = await import('../lib/orders.js')
const { products } = await import('../lib/catalog.js')
const { PROVIDERS } = await import('../lib/payments.js')

const customer = { fullName: 'Ada Test', email: 'Ada@Example.com', phone: '0803 123 4567' }
const delivery = { state: 'Lagos', city: 'Ikeja', address: '12 Sample Close, Allen Avenue' }
const checkout = (items, extra = {}) => createCheckout({ provider: 'paystack', customer, delivery, items, ...extra }, 'https://shop.test')

test('creates order priced by the SERVER and initialises Paystack in kobo', async () => {
  // Client tries to sneak a price in — must be ignored.
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 2, price: 1 }])
  assert.match(r.authorizationUrl, /^https:\/\/checkout\.paystack\.com\/PSA-/)
  const o = await orders.get(r.reference)
  assert.equal(o.subtotal, 36000)
  assert.equal(o.delivery, 5000)
  assert.equal(o.total, 41000)
  assert.equal(tx.get(r.reference).amount, 4100000)
  assert.equal(o.status, 'pending_payment')
  assert.equal(o.customer.email, 'ada@example.com')
  assert.equal(o.customer.phone, '+2348031234567')
})

test('returning from Paystack without paying does NOT mark paid', async () => {
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }])
  tx.get(r.reference).status = 'abandoned'
  const o = await verifyOrder(r.reference)
  assert.equal(o.status, 'payment_failed')
})

test('successful payment is verified, stock reduced exactly once (idempotent)', async () => {
  const before = (await products.get('barrier-repair-moisturiser')).stock
  const r = await checkout([{ id: 'barrier-repair-moisturiser', qty: 3 }])
  tx.get(r.reference).status = 'success'
  const o1 = await verifyOrder(r.reference)
  assert.equal(o1.status, 'paid')
  assert.ok(o1.paidAt)
  await verifyOrder(r.reference) // e.g. webhook + confirmation page both verify
  await verifyOrder(r.reference)
  assert.equal((await products.get('barrier-repair-moisturiser')).stock, before - 3)
  // Cancelling before dispatch puts them back.
  await adminSetOrderStatus(r.reference, 'cancelled')
  assert.equal((await products.get('barrier-repair-moisturiser')).stock, before)
})

test('two simultaneous verifications deduct stock once', async () => {
  const before = (await products.get('barrier-repair-moisturiser')).stock
  const r = await checkout([{ id: 'barrier-repair-moisturiser', qty: 2 }])
  tx.get(r.reference).status = 'success'
  await Promise.all([verifyOrder(r.reference), verifyOrder(r.reference)])
  assert.equal((await products.get('barrier-repair-moisturiser')).stock, before - 2)
})

test('a discounted product is charged at its discounted price', async () => {
  await products.update('oil-free-gel-moisturiser', { salePrice: 20000 })
  const r = await checkout([{ id: 'oil-free-gel-moisturiser', qty: 1 }])
  assert.equal((await orders.get(r.reference)).subtotal, 20000)
})

test('an order whose payment failed cannot be shipped', async () => {
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }])
  await verifyOrder(r.reference) // provider reports "abandoned"
  await assert.rejects(adminSetOrderStatus(r.reference, 'processing'), /Unpaid orders can only be cancelled/)
})

test('amount mismatch is never accepted as paid', async () => {
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }])
  Object.assign(tx.get(r.reference), { status: 'success', amount: 100 }) // ₦1 instead of ₦23,000
  const o = await verifyOrder(r.reference)
  assert.equal(o.status, 'payment_failed')
  assert.match(o.history.at(-1).note, /mismatch/)
})

test('wrong currency is never accepted as paid', async () => {
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }])
  Object.assign(tx.get(r.reference), { status: 'success', currency: 'USD' })
  assert.equal((await verifyOrder(r.reference)).status, 'payment_failed')
})

test('pending transaction stays pending', async () => {
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }])
  tx.get(r.reference).status = 'ongoing'
  assert.equal((await verifyOrder(r.reference)).status, 'pending_payment')
})

test('rejects quantities above stock, out-of-stock and unknown products', async () => {
  await assert.rejects(checkout([{ id: 'tinted-mineral-sunscreen', qty: 7 }]), /Only 6/)
  await assert.rejects(checkout([{ id: 'niacinamide-balancing-serum', qty: 1 }]), /Only 0/)
  await assert.rejects(checkout([{ id: 'does-not-exist', qty: 1 }]), /no longer available/)
  await assert.rejects(checkout([{ id: 'gentle-hydrating-cleanser', qty: 11 }]), /up to 10/)
  await assert.rejects(checkout([]), /cart is empty/)
})

test('rejects invalid customer / delivery details with field errors', async () => {
  await assert.rejects(
    createCheckout({ provider: 'paystack', customer: { fullName: '', email: 'x', phone: '1' }, delivery: { state: 'Atlantis' }, items: [{ id: 'gentle-hydrating-cleanser', qty: 1 }] }, 'x'),
    (err) => err.status === 422 && ['fullName', 'email', 'phone', 'state', 'city', 'address'].every((k) => k in err.extra.fields),
  )
})

test('sample products can never be bought with a LIVE key', async () => {
  const { CONFIG } = await import('../lib/env.js')
  const prev = CONFIG.paystack.secretKey
  CONFIG.paystack.secretKey = 'sk_live_simulated'
  // Without an explicit opt-in a live key is refused altogether.
  await assert.rejects(checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }]), (e) => e.extra.code === 'PAYMENT_NOT_CONFIGURED')
  CONFIG.paystack.allowLive = true
  await assert.rejects(checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }]), (e) => e.extra.code === 'PLACEHOLDER_PRODUCT')
  CONFIG.paystack.allowLive = false
  CONFIG.paystack.secretKey = prev
})

test('admin cannot mark unpaid orders as shipped (and cannot set "paid")', async () => {
  const r = await checkout([{ id: 'gentle-hydrating-cleanser', qty: 1 }])
  await assert.rejects(adminSetOrderStatus(r.reference, 'shipped'), /Unpaid orders can only be cancelled/)
  await assert.rejects(adminSetOrderStatus(r.reference, 'paid'), /Invalid status/)
  assert.equal((await adminSetOrderStatus(r.reference, 'cancelled')).status, 'cancelled')
})

test('webhook signature: valid accepted, forged rejected', () => {
  const raw = Buffer.from(JSON.stringify({ event: 'charge.success', data: { reference: 'PSA-X-1' } }))
  const good = createHmac('sha512', 'sk_test_simulated').update(raw).digest('hex')
  assert.equal(PROVIDERS.paystack.verifyWebhook(raw, { 'x-paystack-signature': good }), 'PSA-X-1')
  assert.equal(PROVIDERS.paystack.verifyWebhook(raw, { 'x-paystack-signature': 'f'.repeat(128) }), null)
  assert.equal(PROVIDERS.paystack.verifyWebhook(raw, {}), null)
})

test('secret key only ever sent to api.paystack.co', () => {
  assert.ok(calls.length > 0 && calls.every((c) => c.startsWith('https://api.paystack.co/')))
})
