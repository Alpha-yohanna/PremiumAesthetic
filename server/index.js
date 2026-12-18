// ------------------------------------------------------------------
// Premium Skin Aesthetics — API server (Node 22+)
//
//   npm run server   → API on http://localhost:8787 (Vite proxies /api in dev)
//   npm start        → serves the built site from dist/ + the API
// ------------------------------------------------------------------
import { createServer } from 'node:http'
import { join } from 'node:path'
import { CONFIG, ROOT } from './lib/env.js'
import { applyCors, HttpError, rateLimit, readJson, readRaw, safeEqual, sendJson, serveStatic } from './lib/http.js'
import { getSession, requireAdmin, requireUser, supabaseConfigured } from './lib/auth.js'
import { paymentStatus, PROVIDERS } from './lib/payments.js'
import { createProduct, listPublicCategories, listPublicProducts, products, updateProduct } from './lib/catalog.js'
import { adminAddOrderNote, adminSetOrderStatus, createCheckout, orders, publicOrder, verifyOrder, ORDER_STATUSES } from './lib/orders.js'
import {
  adminSetBookingStatus,
  availability,
  bookingPayments,
  bookings,
  createBooking,
  publicBooking,
  retryBookingPayment,
  verifyBookingPayment,
  BOOKING_STATUSES,
} from './lib/bookings.js'
import { db } from './lib/db/index.js'
import { settleStalePayments } from './lib/reconcile.js'
import { logWebhook } from './lib/webhooks.js'
import { adjustStock, adminProduct, adminStore, deleteAnnouncement, deleteCategory, liveAnnouncements, saveAnnouncement, saveCategory, updateSettings } from './lib/admin.js'
import { EMAIL_RE } from '../src/shared/validation.js'
import { BOOKING } from '../src/shared/booking.js'

const { subscribers } = db
const DIST = join(ROOT, 'dist')

function siteUrl(req) {
  if (CONFIG.publicSiteUrl) return CONFIG.publicSiteUrl
  const origin = req.headers.origin
  if (origin && /^https?:\/\/[\w.-]+(:\d+)?$/.test(origin)) return origin
  return `http://localhost:${CONFIG.port}`
}

/** What the payment provider's redirect says. Only hints: the server always checks for itself. */
const returnHints = (url) => ({
  transactionId: url.searchParams.get('transaction_id') ?? undefined,
  abandoned: url.searchParams.get('cancelled') === '1',
})

// ---------------------------------------------------------------- routes
// [method, pattern, handler(req, res, params, url)]
const routes = [
  ['GET', '/api/health', () => ({ ok: true, database: db.driver })],

  ['GET', '/api/config', () => ({
    payments: paymentStatus(),
    booking: { configured: BOOKING.configured },
    accounts: { configured: supabaseConfigured() },
  })],

  ['GET', '/api/products', async () => ({ products: await listPublicProducts() })],
  ['GET', '/api/categories', async () => ({ categories: await listPublicCategories() })],
  ['GET', '/api/announcements', async () => ({ announcements: await liveAnnouncements() })],

  // ---- checkout
  ['POST', '/api/orders', async (req) => {
    rateLimit(req, 'checkout', 10)
    const body = await readJson(req)
    // Optional: a signed-in customer's order is linked to their account.
    const session = await getSession(req).catch(() => null)
    return createCheckout(body, siteUrl(req), session?.user ?? null)
  }],

  ['GET', '/api/orders/verify', async (req, _res, _p, url) => {
    rateLimit(req, 'verify', 30)
    const reference = url.searchParams.get('reference') ?? ''
    return { order: publicOrder(await verifyOrder(reference, returnHints(url))) }
  }],

  ['GET', '/api/orders/track', async (req, _res, _p, url) => {
    rateLimit(req, 'track', 20)
    const reference = (url.searchParams.get('reference') ?? '').trim().toUpperCase()
    const email = (url.searchParams.get('email') ?? '').trim().toLowerCase()
    const order = await orders.get(reference)
    // Same response for "no order" and "wrong email" to avoid leaking references.
    if (!order || !safeEqual(order.customer.email, email)) throw new HttpError(404, 'We could not find an order with those details.')
    return { order: publicOrder(order) }
  }],

  // ---- customer account (Supabase session required)
  ['GET', '/api/account/orders', async (req) => {
    const { user } = await requireUser(req)
    // A customer sees orders placed while signed in, plus guest orders made
    // with the same email address once that address is VERIFIED.
    const mine = await orders.listForCustomer(user.id, user.emailConfirmed ? user.email : null)
    return { orders: mine.map(publicOrder) }
  }],

  ['GET', '/api/account/orders/:reference', async (req, _res, params) => {
    const { user } = await requireUser(req)
    const o = await orders.get(params.reference.toUpperCase())
    const owns = o && (o.userId === user.id || (user.emailConfirmed && !o.userId && o.customer.email === user.email))
    // 404 (not 403) so references belonging to other customers are not revealed.
    if (!owns) throw new HttpError(404, 'Order not found.')
    return { order: publicOrder(o) }
  }],

  ['GET', '/api/account/bookings', async (req) => {
    const { user } = await requireUser(req)
    // Same rule as orders: guest bookings only for a VERIFIED e-mail address.
    const mine = await bookings.listForCustomer(user.id, user.emailConfirmed ? user.email : null)
    return { bookings: mine.map(publicBooking) }
  }],

  ['GET', '/api/admin/whoami', async (req) => {
    const s = await requireAdmin(req)
    return { role: 'admin', via: s.via, email: s.user?.email ?? null }
  }],

  // ---- payment webhooks (signature-verified, raw body)
  ['POST', '/api/webhooks/:provider', async (req, res, params) => {
    const p = PROVIDERS[params.provider]
    if (!p?.configured) throw new HttpError(404, 'Not found.')
    const raw = await readRaw(req, 1_000_000)
    const reference = p.verifyWebhook(raw, req.headers)
    if (reference === null) throw new HttpError(401, 'Invalid signature.')
    // The event only says which transaction to look at: both re-verify with the provider API.
    // Without a usable answer they reply 503, which asks for the event again later.
    const options = { transactionId: p.webhookTransactionId?.(raw), mustAnswer: true }
    let outcome = 'processed'
    try {
      if (reference && (await orders.get(reference))) await verifyOrder(reference, options)
      else if (reference && (await bookingPayments.get(reference))) await verifyBookingPayment(reference, options)
      else outcome = 'ignored'
    } catch (err) {
      outcome = 'retry'
      throw err
    } finally {
      await logWebhook(params.provider, raw, reference, outcome)
    }
    return { received: true }
  }],

  // ---- bookings
  ['GET', '/api/bookings/availability', (_req, _res, _p, url) => availability(url.searchParams.get('date'))],

  ['POST', '/api/bookings', async (req) => {
    rateLimit(req, 'booking', 6)
    const body = await readJson(req, 20_000)
    const session = await getSession(req).catch(() => null)
    const { booking, authorizationUrl } = await createBooking(body, siteUrl(req), session?.user ?? null)
    return { booking: publicBooking(booking), authorizationUrl }
  }],

  ['GET', '/api/bookings/verify', async (req, _res, _p, url) => {
    rateLimit(req, 'verify', 30)
    const { booking, attempt } = await verifyBookingPayment(url.searchParams.get('reference') ?? '', returnHints(url))
    return { booking: { ...publicBooking(booking), paymentProvider: attempt.provider } }
  }],

  ['POST', '/api/bookings/pay', async (req) => {
    rateLimit(req, 'checkout', 10)
    const { reference, provider } = await readJson(req, 2_000)
    const { booking, authorizationUrl } = await retryBookingPayment(reference, siteUrl(req), provider)
    return { booking: publicBooking(booking), authorizationUrl }
  }],

  // ---- newsletter
  ['POST', '/api/newsletter', async (req) => {
    rateLimit(req, 'newsletter', 5)
    const { email } = await readJson(req, 2_000)
    const clean = String(email ?? '').trim().toLowerCase()
    if (!EMAIL_RE.test(clean) || clean.length > 200) throw new HttpError(422, 'Please enter a valid email address.')
    await subscribers.add(clean)
    return { subscribed: true }
  }],

  // ---- admin
  ['GET', '/api/admin/summary', async (req) => {
    await requireAdmin(req)
    const [o, b, s] = await Promise.all([orders.list(), bookings.list(), subscribers.list()])
    return {
      orderStatuses: ORDER_STATUSES,
      bookingStatuses: BOOKING_STATUSES,
      payments: paymentStatus(),
      counts: { orders: o.length, bookings: b.length, subscribers: s.length },
    }
  }],
  ['GET', '/api/admin/orders', async (req) => {
    await requireAdmin(req)
    return { orders: await orders.list() }
  }],
  ['PATCH', '/api/admin/orders/:reference', async (req, _res, params) => {
    await requireAdmin(req)
    const { status, note } = await readJson(req, 5_000)
    return { order: await adminSetOrderStatus(params.reference, status, note) }
  }],
  ['GET', '/api/admin/bookings', async (req) => {
    await requireAdmin(req)
    return { bookings: await bookings.list() }
  }],
  ['PATCH', '/api/admin/bookings/:id', async (req, _res, params) => {
    await requireAdmin(req)
    const { status } = await readJson(req, 2_000)
    return { booking: await adminSetBookingStatus(params.id, status) }
  }],
  ['GET', '/api/admin/products', async (req) => {
    await requireAdmin(req)
    return { products: await products.list() }
  }],
  ['POST', '/api/admin/products', async (req) => {
    await requireAdmin(req)
    return { product: adminProduct(await createProduct(await readJson(req, 20_000))) }
  }],
  ['PATCH', '/api/admin/products/:id', async (req, _res, params) => {
    await requireAdmin(req)
    return { product: adminProduct(await updateProduct(params.id, await readJson(req, 20_000))) }
  }],
  ['DELETE', '/api/admin/products/:id', async (req, _res, params) => {
    await requireAdmin(req)
    if (!(await products.remove(params.id))) throw new HttpError(404, 'Product not found.')
    return { deleted: true }
  }],
  ['POST', '/api/admin/products/:id/stock', async (req, _res, params) => {
    await requireAdmin(req)
    return { product: await adjustStock(params.id, await readJson(req, 5_000)) }
  }],
  ['GET', '/api/admin/subscribers', async (req) => {
    await requireAdmin(req)
    return { subscribers: await subscribers.list() }
  }],

  // ---- admin dashboard
  ['GET', '/api/admin/store', async (req) => adminStore(await requireAdmin(req))],
  ['POST', '/api/admin/orders/:reference/notes', async (req, _res, params) => {
    await requireAdmin(req)
    const { note } = await readJson(req, 5_000)
    return { order: await adminAddOrderNote(params.reference, note) }
  }],
  ['POST', '/api/admin/categories', async (req) => {
    await requireAdmin(req)
    return { category: await saveCategory(await readJson(req, 5_000)) }
  }],
  ['PATCH', '/api/admin/categories/:id', async (req, _res, params) => {
    await requireAdmin(req)
    return { category: await saveCategory(await readJson(req, 5_000), params.id) }
  }],
  ['DELETE', '/api/admin/categories/:id', async (req, _res, params) => {
    await requireAdmin(req)
    await deleteCategory(params.id)
    return { deleted: true }
  }],
  ['POST', '/api/admin/announcements', async (req) => {
    await requireAdmin(req)
    return { announcement: await saveAnnouncement(await readJson(req, 10_000)) }
  }],
  ['PATCH', '/api/admin/announcements/:id', async (req, _res, params) => {
    await requireAdmin(req)
    return { announcement: await saveAnnouncement(await readJson(req, 10_000), params.id) }
  }],
  ['DELETE', '/api/admin/announcements/:id', async (req, _res, params) => {
    await requireAdmin(req)
    await deleteAnnouncement(params.id)
    return { deleted: true }
  }],
  ['PATCH', '/api/admin/settings', async (req) => {
    const session = await requireAdmin(req)
    return { settings: await updateSettings(await readJson(req, 10_000), session) }
  }],
]

const compiled = routes.map(([method, pattern, handler]) => {
  const keys = []
  const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)'))}$`)
  return { method, re, keys, handler }
})

/** Handles one request. Used by the standalone server below and by Vercel (api/index.js). */
export async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost')
  try {
    if (!url.pathname.startsWith('/api/')) {
      if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, DIST)
      throw new HttpError(405, 'Method not allowed.')
    }
    if (applyCors(req, res, CONFIG.corsOrigins)) return
    let pathMatched = false
    for (const r of compiled) {
      const m = url.pathname.match(r.re)
      if (!m) continue
      pathMatched = true
      if (r.method !== req.method) continue
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]))
      const result = await r.handler(req, res, params, url)
      return sendJson(res, 200, result)
    }
    throw new HttpError(pathMatched ? 405 : 404, pathMatched ? 'Method not allowed.' : 'Not found.')
  } catch (err) {
    if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message, ...err.extra })
    console.error('[server] unexpected error', err)
    return sendJson(res, 500, { error: 'Something went wrong. Please try again.' })
  }
}

const server = createServer(handleRequest)

// On Vercel (which sets VERCEL=1) each request runs in a serverless function
// (api/index.js): there is no port to listen on and no process that stays up
// for timers. Locally (`npm run dev`, `npm start`, tests) nothing changes.
const ON_VERCEL = Boolean(process.env.VERCEL)

if (!ON_VERCEL) server.listen(CONFIG.port, () => {
  const pay = paymentStatus()
    .map((p) => `${p.label}: ${p.available ? p.mode : 'not configured'}`)
    .join(', ')
  if (PROVIDERS.flutterwave.problem) console.error(`  ⚠ Flutterwave is switched off: ${PROVIDERS.flutterwave.problem}.`)
  else if (PROVIDERS.flutterwave.configured && !CONFIG.flutterwave.webhookHash) console.error('  ⚠ FLW_SECRET_HASH is empty, so Flutterwave webhooks will be refused.')
  for (const p of Object.values(PROVIDERS)) {
    if (p.ready && !p.configured) console.error(`  ⚠ ${p.label} (test mode) is switched off because live payments are on: a test card must never pay for a real order.`)
  }
  if (CONFIG.paystack.secretKey && !PROVIDERS.paystack.ready) {
    console.error('  ⚠ PAYSTACK_SECRET_KEY is not a test key (sk_test_…), so Paystack is switched off. Live payments also need PAYSTACK_ALLOW_LIVE=true.')
  }
  console.log(`Premium Skin API listening on http://localhost:${CONFIG.port}`)
  console.log(`  database → ${db.driver === 'supabase' ? `Supabase (${new URL(CONFIG.supabase.url).hostname})` : 'JSON files in server/data — set SUPABASE_SECRET_KEY to store data in Supabase'}`)
  db.ping().catch((err) => console.error(`  ⚠ database check failed: ${err.message}\n    Check SUPABASE_SECRET_KEY and that the migrations in supabase/migrations have been applied.`))
  console.log(`  payments → ${pay}`)
  console.log(`  accounts → ${supabaseConfigured() ? 'Supabase configured' : 'not configured (set VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY)'}`)
  console.log(`  admin    → ${[supabaseConfigured() && 'Supabase admin role', CONFIG.adminToken.length >= 16 && 'ADMIN_TOKEN'].filter(Boolean).join(' + ') || 'disabled'}`)
})

// Closes payments nobody came back for, and picks up any whose webhook was lost.
// Not on Vercel: a function is frozen between requests, so the timer would not run.
if (!ON_VERCEL) setInterval(() => settleStalePayments().catch((err) => console.error('[payments] stale check failed:', err.message)), 10 * 60_000).unref()

// Exported for integration tests (server/tests/auth.test.mjs).
export default server
