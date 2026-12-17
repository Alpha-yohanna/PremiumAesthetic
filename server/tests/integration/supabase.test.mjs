// Full-stack integration tests: the real API server against a real, LOCAL
// Supabase (PostgreSQL + Auth + RLS). Only the payment provider is simulated.
//
//   supabase start                  (needs Docker; applies supabase/migrations)
//   npm run test:supabase
//
// with the local keys from `supabase status` in the environment:
//   TEST_SUPABASE_URL, TEST_SUPABASE_PUBLISHABLE_KEY, TEST_SUPABASE_SECRET_KEY
//
// Refuses to run against anything but localhost: it creates and deletes data.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

const { TEST_SUPABASE_URL: URL_, TEST_SUPABASE_PUBLISHABLE_KEY: PUBLIC_KEY, TEST_SUPABASE_SECRET_KEY: SECRET_KEY } = process.env
assert.ok(URL_ && PUBLIC_KEY && SECRET_KEY, 'Set TEST_SUPABASE_URL, TEST_SUPABASE_PUBLISHABLE_KEY and TEST_SUPABASE_SECRET_KEY')
assert.ok(['localhost', '127.0.0.1'].includes(new URL(URL_).hostname), 'Integration tests only run against a local Supabase')

Object.assign(process.env, {
  PORT: '0',
  SUPABASE_URL: URL_,
  SUPABASE_PUBLISHABLE_KEY: PUBLIC_KEY,
  SUPABASE_SECRET_KEY: SECRET_KEY,
  PAYSTACK_SECRET_KEY: 'sk_test_simulated',
  FLUTTERWAVE_SECRET_KEY: '',
  FLW_SECRET_KEY: '',
  ALLOW_PLACEHOLDER_PRODUCTS: 'true',
  ADMIN_TOKEN: '',
  CORS_ORIGINS: 'https://shop.example',
})

// ---- simulated Paystack; everything else is real
const tx = new Map()
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url)
  if (url.hostname !== 'api.paystack.co') return realFetch(input, init)
  const json = (body) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })
  if (url.pathname === '/transaction/initialize') {
    const b = JSON.parse(init.body)
    tx.set(b.reference, { status: 'abandoned', amount: b.amount, currency: b.currency })
    return json({ status: true, data: { authorization_url: `https://checkout.paystack.com/${b.reference}` } })
  }
  const reference = url.pathname.split('/').at(-1)
  const t = tx.get(reference)
  return json({ status: true, data: { ...t, reference, channel: 'card', gateway_response: 'sim', paid_at: new Date().toISOString(), id: 1 } })
}

const run = Date.now().toString(36)
const service = createClient(URL_, SECRET_KEY, { auth: { persistSession: false } })
const browser = () => createClient(URL_, PUBLIC_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const anon = browser()
const people = {}
let base
let server

async function person(name) {
  const email = `${name}-${run}@example.com`
  const { data, error } = await service.auth.admin.createUser({ email, password: 'Passw0rd!x', email_confirm: true, user_metadata: { full_name: `${name} Test`, role: 'admin' } })
  assert.ifError(error)
  const client = browser()
  const signedIn = await client.auth.signInWithPassword({ email, password: 'Passw0rd!x' })
  assert.ifError(signedIn.error)
  people[name] = { id: data.user.id, email, client, token: signedIn.data.session.access_token }
}

const call = async (path, { token, method = 'GET', body, headers } = {}) => {
  const res = await realFetch(base + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) }
}
const customer = (email) => ({ fullName: 'Ada Test', email, phone: '0803 123 4567' })
const delivery = { state: 'Lagos', city: 'Ikeja', address: '12 Sample Close, Allen Avenue', instructions: 'Call first' }
const order = async (items, { token, email = people.ada.email } = {}) => {
  const r = await call('/api/orders', { method: 'POST', token, body: { provider: 'paystack', customer: customer(email), delivery, items } })
  assert.equal(r.status, 200, JSON.stringify(r.body))
  return r.body.reference
}
const pay = (ref) => {
  tx.get(ref).status = 'success'
  return call(`/api/orders/verify?reference=${ref}`)
}
const stock = async (id) => (await service.from('products').select('stock').eq('id', id).single()).data.stock

before(async () => {
  for (const name of ['ada', 'bola', 'boss']) await person(name)
  assert.ifError((await service.from('profiles').update({ role: 'admin' }).eq('id', people.boss.id)).error)
  server = (await import('../../index.js')).default
  if (!server.listening) await new Promise((r) => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  server?.close()
  for (const p of Object.values(people)) await service.auth.admin.deleteUser(p.id)
  await service.from('orders').delete().like('customer_email', `%${run}@example.com`)
  await service.from('bookings').delete().like('email', `%${run}@example.com`)
  await service.from('subscribers').delete().like('email', `%${run}@example.com`)
})

const admin = (path, opts = {}) => call(`/api/admin${path}`, { token: people.boss.token, ...opts })

// ---------------------------------------------------------------- database & API
test('the server stores data in Supabase', async () => {
  assert.equal((await call('/api/health')).body.database, 'supabase')
})

test('catalogue and categories come from the database', async () => {
  const { products } = (await call('/api/products')).body
  assert.ok(products.length >= 12)
  assert.ok(products.every((p) => p.price > 0 && p.category && !('lowStockThreshold' in p)))
  assert.ok((await call('/api/categories')).body.categories.some((c) => c.id === 'serums' && c.label === 'Serums'))
})

test('sign-up creates a customer profile and ignores a requested admin role', async () => {
  const { data } = await people.ada.client.from('profiles').select('*')
  assert.equal(data.length, 1)
  assert.deepEqual([data[0].role, data[0].email, data[0].full_name], ['customer', people.ada.email, 'ada Test'])
})

test('order → payment → stock → dispatch, with the order linked to the account', async () => {
  const before = await stock('barrier-repair-moisturiser')
  const ref = await order([{ id: 'barrier-repair-moisturiser', qty: 2, price: 1 }], { token: people.ada.token })
  assert.equal(await stock('barrier-repair-moisturiser'), before, 'nothing is deducted before payment')

  // The webhook and the confirmation page arriving together must count once.
  tx.get(ref).status = 'success'
  const results = await Promise.all(Array.from({ length: 5 }, () => call(`/api/orders/verify?reference=${ref}`)))
  assert.ok(results.every((r) => r.body.order.status === 'paid' && r.body.order.total === 73000))
  assert.equal(await stock('barrier-repair-moisturiser'), before - 2)

  const mine = (await call('/api/account/orders', { token: people.ada.token })).body.orders
  assert.ok(mine.some((o) => o.reference === ref))
  assert.equal((await call(`/api/account/orders/${ref}`, { token: people.bola.token })).status, 404)

  assert.equal((await admin(`/orders/${ref}`, { method: 'PATCH', body: { status: 'processing', note: 'Packing' } })).status, 200)
  assert.equal((await admin(`/orders/${ref}/notes`, { method: 'POST', body: { note: 'SECRET staff note' } })).status, 200)
  const tracked = await call(`/api/orders/track?reference=${ref}&email=${people.ada.email}`)
  assert.equal(tracked.body.order.status, 'processing')
  assert.ok(!JSON.stringify(tracked.body).includes('SECRET'), 'internal notes stay internal')

  // Cancelling before dispatch returns the stock.
  assert.equal((await admin(`/orders/${ref}`, { method: 'PATCH', body: { status: 'cancelled' } })).status, 200)
  assert.equal(await stock('barrier-repair-moisturiser'), before)
})

test('a dispatched order that is refunded does not return to stock', async () => {
  const before = await stock('smoothing-body-lotion')
  const ref = await order([{ id: 'smoothing-body-lotion', qty: 1 }])
  await pay(ref)
  for (const status of ['processing', 'shipped', 'refunded']) assert.equal((await admin(`/orders/${ref}`, { method: 'PATCH', body: { status } })).status, 200)
  assert.equal(await stock('smoothing-body-lotion'), before - 1)
})

test('unpaid and failed orders cannot be dispatched', async () => {
  const ref = await order([{ id: 'smoothing-body-lotion', qty: 1 }])
  assert.equal((await admin(`/orders/${ref}`, { method: 'PATCH', body: { status: 'shipped' } })).status, 409)
  assert.equal((await call(`/api/orders/verify?reference=${ref}`)).body.order.status, 'payment_failed')
  assert.equal((await admin(`/orders/${ref}`, { method: 'PATCH', body: { status: 'shipped' } })).status, 409)
})

test('booking and newsletter forms are saved, and signing up twice is fine', async () => {
  const date = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
  // A free follow-up: fixed-price treatments must be paid before staff can confirm them (see bookings.test.mjs).
  const b = await call('/api/bookings', { method: 'POST', body: { ...customer(people.ada.email), treatmentId: 'review', date, timeWindow: 'Morning', notes: 'Hi' } })
  assert.equal(b.status, 200, JSON.stringify(b.body))
  const row = (await admin('/bookings')).body.bookings.find((x) => x.id === b.body.booking.id)
  assert.deepEqual([row.date, row.timeWindow, row.status], [date, 'Morning', 'requested'])
  assert.equal((await admin(`/bookings/${row.id}`, { method: 'PATCH', body: { status: 'confirmed' } })).body.booking.status, 'confirmed')

  for (let i = 0; i < 2; i++) assert.equal((await call('/api/newsletter', { method: 'POST', body: { email: `N-${run}@example.com` } })).status, 200)
  assert.equal((await admin('/subscribers')).body.subscribers.filter((s) => s.email === `n-${run}@example.com`).length, 1)
})

test('a time slot cannot be double-booked by simultaneous requests', async () => {
  const slot = (i) => ({ id: `APT-${run}-${i}`, treatment_id: 't', treatment_name: 'T', date: '2099-01-01', time: '10:00', full_name: 'Ada Test', email: people.ada.email, phone: '+2348031234567' })
  const res = await Promise.all([0, 1, 2, 3].map((i) => service.rpc('create_booking', { p_booking: slot(i), p_capacity: 1 })))
  assert.equal(res.filter((r) => r.data === true).length, 1)
})

test('admin: products, stock, categories, announcements and settings round-trip', async () => {
  const cat = (await admin('/categories', { method: 'POST', body: { name: `Cat ${run}`, description: '' } })).body.category
  const created = await admin('/products', { method: 'POST', body: { name: `Serum ${run}`, category: cat.id, price: 10000, salePrice: 8000, stock: 5, lowStockThreshold: 3, status: 'active', featured: true, description: 'A long enough description.' } })
  assert.equal(created.status, 200, JSON.stringify(created.body))
  const p = created.body.product
  assert.match(p.sku, /^PSA-\d+$/)
  const shown = (await call('/api/products')).body.products.find((x) => x.id === p.id)
  assert.deepEqual([shown.price, shown.regularPrice, shown.bestseller], [8000, 10000, true])

  assert.equal((await admin(`/products/${p.id}`, { method: 'PATCH', body: { price: 7000 } })).status, 422, 'price may not drop below the discount')
  assert.equal((await admin(`/products/${p.id}/stock`, { method: 'POST', body: { mode: 'add', quantity: 4, reason: 'restock' } })).body.product.stock, 9)
  const tooMany = await admin(`/products/${p.id}/stock`, { method: 'POST', body: { mode: 'remove', quantity: 99 } })
  assert.equal(tooMany.body.fields.quantity, 'You can remove at most 9.')
  assert.equal((await admin(`/categories/${cat.id}`, { method: 'DELETE' })).status, 409, 'category still in use')

  await admin(`/products/${p.id}`, { method: 'PATCH', body: { status: 'draft' } })
  assert.ok(!(await call('/api/products')).body.products.some((x) => x.id === p.id), 'drafts are hidden')

  assert.equal((await admin(`/products/${p.id}`, { method: 'DELETE' })).status, 200)
  const undo = await admin('/products', { method: 'POST', body: p })
  assert.deepEqual([undo.body.product?.id, undo.body.product?.sku], [p.id, p.sku], JSON.stringify(undo.body))
  await admin(`/products/${p.id}`, { method: 'DELETE' })
  assert.equal((await admin(`/categories/${cat.id}`, { method: 'DELETE' })).status, 200)

  const a = (await admin('/announcements', { method: 'POST', body: { title: `News ${run}`, message: 'Something worth saying.', type: 'update', published: false, showOnSite: true } })).body.announcement
  const live = async () => (await call('/api/announcements')).body.announcements.some((x) => x.id === a.id)
  assert.equal(await live(), false)
  await admin(`/announcements/${a.id}`, { method: 'PATCH', body: { published: true } })
  assert.equal(await live(), true)
  assert.equal((await admin(`/announcements/${a.id}`, { method: 'DELETE' })).status, 200)

  const s = (await admin('/store')).body.settings
  const saved = await admin('/settings', { method: 'PATCH', body: { ...s, businessEmail: 'hello@example.com', admin: { name: 'Boss Person', phone: '' } } })
  assert.deepEqual([saved.status, saved.body.settings.businessEmail, saved.body.settings.admin.name], [200, 'hello@example.com', 'Boss Person'])
})

test('the dashboard feed reflects real orders, payments and customers', async () => {
  const ref = await order([{ id: 'gentle-hydrating-cleanser', qty: 1 }], { email: `guest-${run}@example.com` })
  await pay(ref)
  const d = (await admin('/store')).body
  const o = d.orders.find((x) => x.id === ref)
  assert.deepEqual([o.status, o.paymentStatus, o.paymentMethod, o.total], ['pending', 'success', 'Card', 23000])
  assert.equal(d.payments.find((x) => x.reference === ref).status, 'success')
  assert.equal(d.customers.find((c) => c.id === o.customerId).guest, true)
  assert.ok(d.stockMovements.some((m) => m.reference === ref && m.quantity === -1))
})

// ---------------------------------------------------------------- authorisation
test('customers and visitors are refused by the admin API', async () => {
  assert.equal((await call('/api/admin/store')).status, 401)
  assert.equal((await call('/api/admin/store', { token: people.ada.token })).status, 403)
})

test('RLS: a visitor reads only public content', async () => {
  assert.ok((await anon.from('products').select('id')).data.length >= 12)
  for (const t of ['orders', 'order_items', 'order_events', 'bookings', 'subscribers', 'stock_movements', 'store_settings', 'profiles']) {
    const { data, error } = await anon.from(t).select('*')
    assert.ok(error || data.length === 0, `${t} must not be readable`)
  }
})

test('RLS: a customer reads only their own orders, and no internal notes', async () => {
  const own = (await people.ada.client.from('orders').select('user_id')).data
  assert.ok(own.length > 0 && own.every((o) => o.user_id === people.ada.id))
  assert.deepEqual((await people.bola.client.from('orders').select('*')).data, [])
  assert.deepEqual((await people.bola.client.from('order_items').select('*')).data, [])
  for (const t of ['order_events', 'bookings', 'subscribers', 'store_settings', 'stock_movements']) assert.deepEqual((await people.ada.client.from(t).select('*')).data, [], t)
  assert.equal((await people.ada.client.from('profiles').select('id')).data.length, 1)
})

test('RLS: nobody can write orders, stock or roles from a browser', async () => {
  for (const c of [anon, people.ada.client, people.boss.client]) {
    const ins = await c.from('orders').insert({ reference: 'HACK', provider: 'paystack', subtotal: 1, delivery_fee: 0, total: 1, customer_name: 'xx', customer_email: 'x', customer_phone: 'x', shipping_state: 'x', shipping_city: 'x', shipping_address: 'x' })
    assert.ok(ins.error)
    assert.ok((await c.from('orders').update({ status: 'paid' }).neq('reference', '')).error)
    for (const [fn, args] of [['mark_order_paid', { p_reference: 'x', p_payment: {} }], ['adjust_stock', { p_product_id: 'x', p_mode: 'set', p_quantity: 1 }], ['create_order', { p_order: {} }]]) assert.ok((await c.rpc(fn, args)).error, fn)
  }
  const before = await stock('gentle-hydrating-cleanser')
  await people.ada.client.from('products').update({ price: 1, stock: 999 }).eq('id', 'gentle-hydrating-cleanser')
  assert.equal(await stock('gentle-hydrating-cleanser'), before)
  assert.ok((await people.ada.client.from('profiles').update({ role: 'admin' }).eq('id', people.ada.id)).error, 'cannot promote self')
  assert.ok((await people.ada.client.from('profiles').update({ email: 'x@y.zz' }).eq('id', people.ada.id)).error, 'cannot change the e-mail copy')
  await people.ada.client.from('profiles').update({ full_name: 'Hacked' }).eq('id', people.bola.id)
  assert.equal((await people.bola.client.from('profiles').select('full_name').single()).data.full_name, 'bola Test')
  assert.ifError((await people.ada.client.from('profiles').update({ full_name: 'Ada New', phone: '+2348031234567' }).eq('id', people.ada.id)).error)
})

test('storage: only administrators can upload images', async () => {
  const png = new Blob([Buffer.from('iVBORw0KGgo=', 'base64')], { type: 'image/png' })
  const up = (c) => c.storage.from('store-media').upload(`test-${run}.png`, png, { contentType: 'image/png' })
  assert.ok((await up(anon)).error)
  assert.ok((await up(people.ada.client)).error)
  assert.ifError((await up(people.boss.client)).error)
  assert.equal((await realFetch(anon.storage.from('store-media').getPublicUrl(`test-${run}.png`).data.publicUrl)).status, 200)
  assert.ifError((await people.boss.client.storage.from('store-media').remove([`test-${run}.png`])).error)
})

test('CORS: only listed origins are allowed', async () => {
  const pre = (origin) => realFetch(`${base}/api/orders`, { method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'POST' } })
  assert.equal((await pre('https://shop.example')).headers.get('access-control-allow-origin'), 'https://shop.example')
  assert.equal((await pre('https://evil.example')).headers.get('access-control-allow-origin'), null)
})
