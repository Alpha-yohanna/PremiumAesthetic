import { randomBytes } from 'node:crypto'
import { computeTotals, MAX_QTY_PER_ITEM, NIGERIAN_STATES } from '../../src/shared/commerce.js'
import { normalisePhone, validateCustomer, validateDelivery } from '../../src/shared/validation.js'
import { db } from './db/index.js'
import { effectivePrice, products } from './catalog.js'
import { HttpError } from './http.js'
import { CONFIG } from './env.js'
import { outcomeOf, paymentRecord, provider, PROVIDERS } from './payments.js'
import { notify } from './notify.js'

export const orders = db.orders

// Statuses an administrator may set. `paid` is deliberately absent: an order
// only becomes paid after server-side verification with the provider.
export const ADMIN_ORDER_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled', 'refunded']
export const ORDER_STATUSES = ['pending_payment', 'paid', 'payment_failed', ...ADMIN_ORDER_STATUSES]

const newReference = () => `PSA-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`

const now = () => new Date().toISOString()

/** 'pending' | 'successful' | 'failed' | 'cancelled' | 'refunded' */
export function orderPaymentStatus(o) {
  if (o.status === 'refunded') return 'refunded'
  if (o.paidAt) return 'successful'
  const last = o.history.findLast((h) => h.kind !== 'note' && h.status !== 'cancelled')?.status
  if (last !== 'payment_failed') return 'pending'
  return ['abandoned', 'cancelled'].includes(o.payment?.status) ? 'cancelled' : 'failed'
}

/** Customer-safe view of an order. */
export function publicOrder(o) {
  return {
    reference: o.reference,
    status: o.status,
    provider: o.provider,
    paymentStatus: orderPaymentStatus(o),
    // Money arrived but did not match the order: staff must check it.
    paymentReview: !o.paidAt && Boolean(o.payment?.mismatch),
    items: o.items,
    subtotal: o.subtotal,
    delivery: o.delivery,
    total: o.total,
    currency: o.currency,
    createdAt: o.createdAt,
    paidAt: o.paidAt ?? null,
    customer: { firstName: o.customer.fullName.split(' ')[0], email: o.customer.email },
    shipping: { city: o.shipping.city, state: o.shipping.state },
    // Internal notes are for staff only.
    history: o.history.filter((h) => h.kind !== 'note').map(({ status, at }) => ({ status, at })),
  }
}

/** Validates the checkout request and prices it from the SERVER catalogue. */
async function buildOrder(body, providerId, user = null) {
  const customer = body.customer ?? {}
  const shipping = body.delivery ?? {}
  const errors = { ...validateCustomer(customer), ...validateDelivery(shipping, NIGERIAN_STATES) }
  if (Object.keys(errors).length) throw new HttpError(422, 'Please check your details.', { fields: errors })

  if (!Array.isArray(body.items) || !body.items.length) throw new HttpError(422, 'Your cart is empty.')
  if (body.items.length > 50) throw new HttpError(422, 'Too many items in one order.')

  const p = PROVIDERS[providerId]
  const merged = new Map()
  for (const { id, qty } of body.items) {
    const q = Number(qty)
    if (typeof id !== 'string' || !Number.isInteger(q) || q < 1) throw new HttpError(422, 'Invalid cart item.')
    merged.set(id, (merged.get(id) ?? 0) + q)
  }

  const items = []
  for (const [id, qty] of merged) {
    const product = await products.get(id)
    if (!product || !product.active) throw new HttpError(409, 'A product in your cart is no longer available.', { productId: id })
    if (qty > MAX_QTY_PER_ITEM) throw new HttpError(422, `You can order up to ${MAX_QTY_PER_ITEM} of each product.`)
    if (product.stock < qty) {
      throw new HttpError(409, `Only ${product.stock} of “${product.name}” left in stock.`, { productId: id, stock: product.stock })
    }
    // Safety net: never take real money for sample catalogue entries.
    if (product.placeholder && (p?.live || !CONFIG.allowPlaceholderProducts)) {
      throw new HttpError(409, `“${product.name}” is a sample product and cannot be purchased yet.`, {
        code: 'PLACEHOLDER_PRODUCT',
        productId: id,
      })
    }
    const price = effectivePrice(product)
    items.push({ id, name: product.name, sku: product.sku ?? null, size: product.size ?? null, price, qty, lineTotal: price * qty })
  }

  const totals = computeTotals(items, shipping.state)
  return {
    reference: newReference(),
    // Supabase user id when the customer was signed in (server-verified).
    userId: user?.id ?? null,
    status: 'pending_payment',
    provider: providerId,
    currency: 'NGN',
    items,
    subtotal: totals.subtotal,
    delivery: totals.delivery,
    total: totals.total,
    customer: {
      fullName: customer.fullName.trim(),
      email: customer.email.trim().toLowerCase(),
      phone: normalisePhone(customer.phone),
    },
    shipping: {
      state: shipping.state,
      city: shipping.city.trim(),
      address: shipping.address.trim(),
      instructions: String(shipping.instructions ?? '').trim() || null,
    },
    createdAt: now(),
    history: [{ status: 'pending_payment', at: now(), by: 'customer' }],
  }
}

export async function createCheckout(body, siteUrl, user = null) {
  const providerId = body.provider ?? 'paystack'
  const p = provider(providerId) // throws 503 PAYMENT_NOT_CONFIGURED when keys are missing
  const order = await buildOrder(body, providerId, user)
  await orders.create(order)

  const callbackUrl = `${siteUrl}/checkout/confirmation?reference=${encodeURIComponent(order.reference)}`
  try {
    const { authorizationUrl } = await p.initialize(order, { callbackUrl, cancelUrl: `${callbackUrl}&cancelled=1` })
    return { reference: order.reference, authorizationUrl }
  } catch (err) {
    await orders.setStatus(order.reference, { status: 'payment_failed', expected: 'pending_payment', note: 'Initialisation failed' })
    throw err
  }
}

/** What a successful transaction must match before the order counts as paid. */
function mismatch(result, order) {
  if (result.reference !== order.reference) return 'Reference'
  if (result.currency !== 'NGN') return 'Currency'
  if (result.amount !== order.total) return 'Amount'
  if (result.metadata?.order_reference && result.metadata.order_reference !== order.reference) return 'Order'
  return null
}

/**
 * Asks the provider for the real transaction state and updates the order.
 * Idempotent: safe to call from the confirmation page AND the webhook.
 * `mustAnswer` (webhooks) reports an unusable answer as 503, so it is sent again.
 */
export async function verifyOrder(reference, { transactionId, abandoned, mustAnswer } = {}) {
  const order = await orders.get(reference)
  if (!order) throw new HttpError(404, 'Order not found.')
  if (order.status !== 'pending_payment' && order.status !== 'payment_failed') return order

  const result = await provider(order.provider).verify(reference, { transactionId })
  const outcome = outcomeOf(result, { abandoned, startedAt: order.createdAt })
  // If someone else moved the order on meanwhile, their change stands.
  const fail = async (note, payment = paymentRecord(result)) => {
    await orders.setStatus(reference, { status: 'payment_failed', expected: order.status, note, payment })
    return orders.get(reference)
  }

  if (outcome === 'success') {
    // Everything must match what WE charged — never trust the redirect.
    const wrong = mismatch(result, order)
    if (wrong) {
      console.error(`[orders] ${wrong.toLowerCase()} mismatch for ${reference}`, result)
      return fail(`${wrong} mismatch — review manually`, { ...result.raw, mismatch: true })
    }
    // Marks paid and deducts stock together, once: the webhook and the
    // confirmation page often arrive at the same moment.
    const changed = await orders.markPaid(reference, result.raw)
    const updated = await orders.get(reference)
    if (changed) notify('order.paid', updated)
    return updated
  }
  if (outcome === 'failed') return fail(null)
  if (outcome === 'cancelled') return fail('Payment was not completed')
  if (outcome === 'unverified' && mustAnswer) throw new HttpError(503, 'Not verified yet.')
  return order // still pending, or nothing new is known
}

export async function adminSetOrderStatus(reference, status, note) {
  if (!ADMIN_ORDER_STATUSES.includes(status)) throw new HttpError(422, 'Invalid status.')
  const order = await orders.get(reference)
  if (!order) throw new HttpError(404, 'Order not found.')
  if (!order.paidAt && status !== 'cancelled') {
    throw new HttpError(409, 'Unpaid orders can only be cancelled.')
  }
  const changed = await orders.setStatus(reference, { status, expected: order.status, note: note ? String(note).trim().slice(0, 300) || null : null, actor: 'admin' })
  if (!changed) throw new HttpError(409, 'This order has just been updated by someone else. Refresh and try again.')
  const updated = await orders.get(reference)
  notify('order.status', updated)
  return updated
}

/** Internal note — never shown to the customer. */
export async function adminAddOrderNote(reference, note) {
  const clean = String(note ?? '').trim().slice(0, 300)
  if (!clean) throw new HttpError(422, 'Write a note first.', { fields: { note: 'Write a note first.' } })
  const order = await orders.get(reference)
  if (!order) throw new HttpError(404, 'Order not found.')
  await orders.addNote(reference, order.status, clean)
  return orders.get(reference)
}
