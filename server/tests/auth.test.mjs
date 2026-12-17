// Role-based access control, tested end-to-end through the real HTTP routes
// against a SIMULATED Supabase Auth/REST API (no network, no real project).
// Run with `npm test`.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dataDir = mkdtempSync(join(tmpdir(), 'psa-auth-test-'))
process.env.DATA_DIR = dataDir
process.env.PORT = '0' // random free port
process.env.SUPABASE_URL = 'https://simulated.supabase.co'
process.env.SUPABASE_SECRET_KEY = '' // always the JSON-file store, whatever .env says
process.env.SUPABASE_ANON_KEY = 'anon-public-key'
process.env.ADMIN_TOKEN = 'legacy-admin-token-0123456789'

// ---- simulated Supabase: three users identified by fake JWTs
const jwt = (name) => `header.${name}.signature`
const USERS = {
  [jwt('ada')]: { id: 'u-ada', email: 'ada@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', role: 'customer' },
  [jwt('bola')]: { id: 'u-bola', email: 'bola@example.com', email_confirmed_at: null, role: 'customer' },
  [jwt('boss')]: { id: 'u-boss', email: 'owner@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', role: 'admin' },
}
const realFetch = globalThis.fetch
const supabaseCalls = []
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url)
  if (u.hostname !== 'simulated.supabase.co') return realFetch(url, init)
  supabaseCalls.push(u.pathname)
  assert.equal(init.headers.apikey, 'anon-public-key', 'only the public anon key may be sent')
  const token = init.headers.Authorization.replace('Bearer ', '')
  const user = USERS[token]
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  if (u.pathname === '/auth/v1/user') return user ? json(user) : json({ msg: 'invalid JWT' }, 401)
  if (u.pathname === '/rest/v1/profiles') {
    // RLS: a user can only read their own profile row.
    const id = u.searchParams.get('id').replace('eq.', '')
    return json(user && user.id === id ? [{ role: user.role }] : [])
  }
  return json({}, 404)
}

// ---- seed orders: Ada (signed in), Ada (guest, same email), Bola (guest), Ada-unverified edge
const order = (reference, extra) => ({
  reference,
  status: 'paid',
  provider: 'paystack',
  currency: 'NGN',
  items: [{ id: 'x', name: 'Serum', qty: 1, price: 1000, lineTotal: 1000 }],
  subtotal: 1000,
  delivery: 0,
  total: 1000,
  customer: { fullName: 'Test Person', email: 'someone@example.com', phone: '+2348030000000' },
  shipping: { state: 'Lagos', city: 'Ikeja', address: '1 Test Street', instructions: null },
  createdAt: '2026-12-01T10:00:00Z',
  history: [{ status: 'paid', at: '2026-12-01T10:00:00Z' }],
  ...extra,
})
writeFileSync(
  join(dataDir, 'orders.json'),
  JSON.stringify([
    order('PSA-ADA-1', { userId: 'u-ada', customer: { fullName: 'Ada Eze', email: 'ada@example.com', phone: '+2348030000000' } }),
    order('PSA-ADA-GUEST', { userId: null, customer: { fullName: 'Ada Eze', email: 'ada@example.com', phone: '+2348030000000' } }),
    order('PSA-BOLA-GUEST', { userId: null, customer: { fullName: 'Bola Ade', email: 'bola@example.com', phone: '+2348030000000' } }),
  ]),
)

let base
let server
before(async () => {
  server = (await import('../index.js')).default
  if (!server.listening) await new Promise((r) => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => {
  server.close()
  globalThis.fetch = realFetch
})

const call = (path, token, init = {}) => realFetch(base + path, { ...init, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) } })

test('config reports accounts as configured', async () => {
  const r = await call('/api/config')
  assert.equal((await r.json()).accounts.configured, true)
})

test('account orders require a valid session', async () => {
  assert.equal((await call('/api/account/orders')).status, 401)
  assert.equal((await call('/api/account/orders', jwt('nobody'))).status, 401)
})

test('a verified customer sees only their own orders (account + verified-email guest orders)', async () => {
  const r = await call('/api/account/orders', jwt('ada'))
  assert.equal(r.status, 200)
  const refs = (await r.json()).orders.map((o) => o.reference).sort()
  assert.deepEqual(refs, ['PSA-ADA-1', 'PSA-ADA-GUEST'])
})

test('an UNVERIFIED email does not unlock guest orders placed with that email', async () => {
  const r = await call('/api/account/orders', jwt('bola'))
  assert.equal(r.status, 200)
  assert.deepEqual((await r.json()).orders, [])
})

test("a customer cannot open another customer's order (404, not 403)", async () => {
  assert.equal((await call('/api/account/orders/PSA-BOLA-GUEST', jwt('ada'))).status, 404)
  assert.equal((await call('/api/account/orders/PSA-ADA-1', jwt('ada'))).status, 200)
})

test('public order data never includes the account id or full address', async () => {
  const { order: o } = await (await call('/api/account/orders/PSA-ADA-1', jwt('ada'))).json()
  assert.equal(o.userId, undefined)
  assert.equal(o.shipping.address, undefined)
})

test('customers are refused on every admin route', async () => {
  for (const [method, path] of [
    ['GET', '/api/admin/orders'],
    ['GET', '/api/admin/products'],
    ['PATCH', '/api/admin/products/gentle-hydrating-cleanser'],
    ['POST', '/api/admin/products'],
    ['PATCH', '/api/admin/orders/PSA-ADA-1'],
    ['GET', '/api/admin/subscribers'],
    ['GET', '/api/admin/store'],
    ['DELETE', '/api/admin/products/gentle-hydrating-cleanser'],
    ['POST', '/api/admin/products/gentle-hydrating-cleanser/stock'],
    ['POST', '/api/admin/orders/PSA-ADA-1/notes'],
    ['POST', '/api/admin/categories'],
    ['DELETE', '/api/admin/categories/serums'],
    ['POST', '/api/admin/announcements'],
    ['PATCH', '/api/admin/settings'],
  ]) {
    const r = await call(path, jwt('ada'), { method, body: method === 'GET' ? undefined : JSON.stringify({ price: 1, stock: 999 }), headers: { 'content-type': 'application/json' } })
    assert.equal(r.status, 403, `${method} ${path} should be forbidden for customers`)
  }
})

test('anonymous requests are refused on admin routes', async () => {
  assert.equal((await call('/api/admin/orders')).status, 401)
})

test('a customer cannot change stock or price (product unchanged)', async () => {
  await call('/api/admin/products/gentle-hydrating-cleanser', jwt('ada'), { method: 'PATCH', body: JSON.stringify({ stock: 999 }), headers: { 'content-type': 'application/json' } })
  const { products } = await (await call('/api/products')).json()
  assert.notEqual(products.find((p) => p.id === 'gentle-hydrating-cleanser').stock, 999)
})

test('a Supabase admin can use admin routes', async () => {
  const who = await call('/api/admin/whoami', jwt('boss'))
  assert.equal(who.status, 200)
  assert.deepEqual(await who.json(), { role: 'admin', via: 'supabase', email: 'owner@example.com' })
  const r = await call('/api/admin/orders', jwt('boss'))
  assert.equal(r.status, 200)
  assert.equal((await r.json()).orders.length, 3)
})

test('an admin can update inventory', async () => {
  const r = await call('/api/admin/products/gentle-hydrating-cleanser', jwt('boss'), { method: 'PATCH', body: JSON.stringify({ stock: 7 }), headers: { 'content-type': 'application/json' } })
  assert.equal(r.status, 200)
  assert.equal((await r.json()).product.stock, 7)
})

test('the legacy ADMIN_TOKEN still works; a wrong token does not', async () => {
  assert.equal((await call('/api/admin/whoami', 'legacy-admin-token-0123456789')).status, 200)
  assert.equal((await call('/api/admin/whoami', 'legacy-admin-token-WRONG-6789')).status, 401)
})

test('tokens are verified with Supabase, never trusted from the client', () => {
  assert.ok(supabaseCalls.includes('/auth/v1/user'))
})
