// ------------------------------------------------------------------
// Payment provider adapters. Secret keys are read from the environment
// on the server only and are never sent to the browser.
//
// Each adapter implements:
//   initialize(order, { callbackUrl, cancelUrl }) → { authorizationUrl }
//   verify(reference, { transactionId }) → { status, amount (NGN), currency, reference, email?, metadata?, raw }
//     status: 'success' | 'failed' | 'pending'
//           | 'not_found'   the provider has no transaction for this reference
//           | 'unverified'  no usable answer; says NOTHING about the payment
//     email / metadata are left undefined when the provider does not reliably
//     return them; otherwise they must match the order or booking.
//   verifyWebhook(rawBody, headers) → reference, '' (genuine but not about a payment) or null (forged)
//   resumeMs, resumeCancelled: may an unfinished payment page be offered again?
//   ready: its keys are usable · live: those keys take real money
//
// While any provider takes real money, test-mode providers are switched off:
// a test card must never pay for a real order or booking.
// ------------------------------------------------------------------
import { createHmac } from 'node:crypto'
import { CONFIG } from './env.js'
import { HttpError, safeEqual } from './http.js'

async function call(url, { method = 'GET', secret, body }) {
  let res
  try {
    res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new HttpError(502, 'Could not reach the payment provider. Please try again.')
  }
  const json = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, json }
}

const webhookEvent = (raw) => {
  try {
    return JSON.parse(raw.toString('utf8'))
  } catch {
    throw new HttpError(400, 'Invalid JSON body.')
  }
}

/** Paystack returns metadata as an object, or as the JSON string it was sent as. */
function parseMetadata(value) {
  if (typeof value !== 'string') return value ?? null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- Paystack
const paystack = {
  id: 'paystack',
  label: 'Paystack',
  resumeMs: 12 * 60 * 60_000,
  resumeCancelled: true,
  get ready() {
    // Only a test key counts, unless live payments were explicitly allowed.
    return CONFIG.paystack.secretKey.startsWith('sk_test_') || (this.live && CONFIG.paystack.allowLive)
  },
  get configured() {
    return this.ready && (this.live || !liveInUse())
  },
  get live() {
    return CONFIG.paystack.secretKey.startsWith('sk_live_')
  },
  async initialize(order, { callbackUrl, cancelUrl }) {
    const { ok, json } = await call('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      secret: CONFIG.paystack.secretKey,
      body: {
        email: order.customer.email,
        amount: order.total * 100, // kobo
        currency: 'NGN',
        reference: order.reference,
        callback_url: callbackUrl,
        metadata: {
          ...(order.metadata ?? { order_reference: order.reference }),
          cancel_action: cancelUrl,
          custom_fields: [
            { display_name: 'Customer', variable_name: 'customer', value: order.customer.fullName },
            { display_name: 'Phone', variable_name: 'phone', value: order.customer.phone },
          ],
        },
      },
    })
    if (!ok || !json.status) throw new HttpError(502, json.message || 'Payment could not be started.')
    return { authorizationUrl: json.data.authorization_url }
  },
  async verify(reference) {
    const { ok, json } = await call(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { secret: CONFIG.paystack.secretKey },
    )
    if (!ok || !json.status) return { status: 'unverified', raw: json }
    const d = json.data
    const status = d.status === 'success' ? 'success' : ['failed', 'abandoned', 'reversed'].includes(d.status) ? 'failed' : 'pending'
    return {
      status,
      amount: d.amount / 100,
      currency: d.currency,
      reference: d.reference,
      email: String(d.customer?.email ?? '').toLowerCase(),
      metadata: parseMetadata(d.metadata),
      raw: { status: d.status, gateway_response: d.gateway_response, channel: d.channel, paid_at: d.paid_at, id: d.id },
    }
  },
  verifyWebhook(raw, headers) {
    const signature = headers['x-paystack-signature']
    if (!signature) return null
    const expected = createHmac('sha512', CONFIG.paystack.secretKey).update(raw).digest('hex')
    if (!safeEqual(signature, expected)) return null
    return webhookEvent(raw)?.data?.reference ?? ''
  },
}

// ---------------------------------------------------------------- Flutterwave (V3 Standard, hosted checkout)
// FLW_ENV chooses the mode, and the keys must belong to that mode. Live mode
// also needs the webhook hash and the https address of the live website.
const FLW_API = 'https://api.flutterwave.com/v3'

/** Turns a V3 verification response into the shape described at the top. */
function readFlutterwave({ ok, status: http, json }) {
  const d = json.data
  if (ok && json.status === 'success' && d?.id && d.tx_ref) {
    return {
      status: d.status === 'successful' ? 'success' : ['failed', 'cancelled'].includes(d.status) ? 'failed' : 'pending',
      amount: Number(d.amount),
      currency: d.currency,
      reference: d.tx_ref,
      // customer.email is not compared: it is not documented to come back unchanged in test mode.
      metadata: d.meta?.booking_id || d.meta?.order_reference ? d.meta : undefined,
      raw: { status: d.status, id: d.id, flw_ref: d.flw_ref, channel: d.payment_type, processor_response: d.processor_response },
    }
  }
  if ([400, 404].includes(http) && /no transaction|not found/i.test(json.message ?? '')) return { status: 'not_found', raw: {} }
  console.error(`[flutterwave] verification gave no usable answer (HTTP ${http}): ${json.message ?? 'no message'}`)
  return { status: 'unverified', raw: {} }
}

const flutterwave = {
  id: 'flutterwave',
  label: 'Flutterwave',
  get live() {
    return CONFIG.flutterwave.env === 'live'
  },
  resumeMs: 60 * 60_000,
  resumeCancelled: false, // a cancelled page is replaced by a new one
  /** Why a key that was supplied is not being used, or null. */
  get problem() {
    const { secretKey, publicKey, env, webhookHash } = CONFIG.flutterwave
    if (!secretKey) return null
    if (env === 'test') {
      if (!secretKey.startsWith('FLWSECK_TEST-')) return 'FLW_ENV is "test" but FLW_SECRET_KEY is not a V3 test key (FLWSECK_TEST-…)'
      if (publicKey && !publicKey.startsWith('FLWPUBK_TEST-')) return 'FLW_ENV is "test" but FLW_PUBLIC_KEY is not a V3 test key (FLWPUBK_TEST-…)'
      return null
    }
    if (env !== 'live') return 'FLW_ENV must be "test" or "live"'
    // Live keys are FLWSECK-<id>-X; newer dashboards add a second segment
    // (FLWSECK-<id>-<suffix>-X). Test keys (FLWSECK_TEST-…) never match.
    if (!/^FLWSECK-[A-Za-z0-9]{16,}(-[A-Za-z0-9]+)*-X$/.test(secretKey)) return 'FLW_ENV is "live" but FLW_SECRET_KEY is not a V3 live secret key (FLWSECK-…-X)'
    if (publicKey && !/^FLWPUBK-[A-Za-z0-9]{16,}(-[A-Za-z0-9]+)*-X$/.test(publicKey)) return 'FLW_ENV is "live" but FLW_PUBLIC_KEY is not a V3 live public key (FLWPUBK-…-X)'
    if (webhookHash.length < 16) return 'live payments need FLW_SECRET_HASH (16+ characters), so a payment is recorded even if the customer closes the page'
    if (!/^https:\/\/(?!localhost\b|127\.|0\.0\.0\.0)[\w.-]+\.[a-z]{2,}(:\d+)?$/i.test(CONFIG.publicSiteUrl)) {
      return 'live payments need PUBLIC_SITE_URL set to the https:// address of the live website, which customers return to'
    }
    return null
  },
  get ready() {
    return Boolean(CONFIG.flutterwave.secretKey) && !this.problem
  },
  get configured() {
    return this.ready && (this.live || !liveInUse())
  },
  async initialize(order, { callbackUrl }) {
    const { ok, status, json } = await call(`${FLW_API}/payments`, {
      method: 'POST',
      secret: CONFIG.flutterwave.secretKey,
      body: {
        tx_ref: order.reference,
        amount: order.total,
        currency: 'NGN',
        // Flutterwave adds its own ?status=…&tx_ref=…&transaction_id=…
        redirect_url: callbackUrl.split('?')[0],
        customer: { email: order.customer.email, phonenumber: order.customer.phone, name: order.customer.fullName },
        customizations: { title: 'Premium Skin Aesthetics' },
        meta: order.metadata ?? { order_reference: order.reference },
      },
    })
    if (!ok || json.status !== 'success' || !String(json.data?.link).startsWith('https://')) {
      console.error(`[flutterwave] payment could not be started (HTTP ${status}): ${json.message ?? 'no message'}`)
      throw new HttpError(502, 'Payment could not be started. You have not been charged. Please try again.')
    }
    return { authorizationUrl: json.data.link }
  },
  async verify(reference, { transactionId } = {}) {
    const secret = CONFIG.flutterwave.secretKey
    if (/^\d{1,20}$/.test(transactionId ?? '')) {
      const byId = await call(`${FLW_API}/transactions/${transactionId}/verify`, { secret }).catch(() => null)
      const result = byId && readFlutterwave(byId)
      // The ID comes from a URL or event, so it only counts if it is for this very reference.
      if (result?.status === 'success' && result.reference === reference) return result
    }
    return readFlutterwave(await call(`${FLW_API}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, { secret }))
  },
  verifyWebhook(raw, headers) {
    if (!CONFIG.flutterwave.webhookHash) throw new HttpError(503, 'Webhook is not configured.')
    if (!safeEqual(headers['verif-hash'] ?? '', CONFIG.flutterwave.webhookHash)) return null
    const reference = webhookEvent(raw)?.data?.tx_ref
    return typeof reference === 'string' ? reference : ''
  },
  webhookTransactionId: (raw) => String(webhookEvent(raw)?.data?.id ?? ''),
}

export const PROVIDERS = { paystack, flutterwave }

/** Is any provider set up to take real money? */
export const liveInUse = () => Object.values(PROVIDERS).some((p) => p.ready && p.live)

export function provider(id) {
  const p = PROVIDERS[id]
  if (!p) throw new HttpError(400, 'Unknown payment provider.')
  if (!p.configured) {
    throw new HttpError(503, 'Online payment is not available yet.', { code: 'PAYMENT_NOT_CONFIGURED' })
  }
  return p
}

/** An unfinished payment older than this is checked and, if nothing was paid, closed. */
export const STALE_PAYMENT_MS = 60 * 60_000

/**
 * What a verification means for an order or booking:
 * 'success' | 'failed' | 'cancelled' | 'pending' | 'unverified' (change nothing).
 * `abandoned` is the browser's claim that the customer backed out. It counts
 * only when the provider agrees that no transaction exists.
 */
export function outcomeOf(result, { abandoned = false, startedAt }) {
  if (result.status === 'not_found') {
    return abandoned || Date.now() - Date.parse(startedAt) > STALE_PAYMENT_MS ? 'cancelled' : 'unverified'
  }
  // "abandoned" is Paystack's word for opened but never completed.
  if (result.status === 'failed' && ['abandoned', 'cancelled'].includes(result.raw.status)) return 'cancelled'
  return result.status
}

/** Stored with a cancelled payment for which the provider has no record. */
export const paymentRecord = (result) => (result.status === 'not_found' ? { status: 'cancelled' } : result.raw)

export function paymentStatus() {
  return Object.values(PROVIDERS).map((p) => ({
    id: p.id,
    label: p.label,
    available: p.configured,
    mode: p.configured ? (p.live ? 'live' : 'test') : null,
  }))
}
