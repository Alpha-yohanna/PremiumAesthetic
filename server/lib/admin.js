// ------------------------------------------------------------------
// Data and edits for the admin dashboard (src/admin). Every function here is
// reached only through requireAdmin() in index.js.
//
// The store keeps one combined order status (pending_payment → paid → …);
// the dashboard shows fulfilment and payment separately, so orders are
// translated on the way out.
// ------------------------------------------------------------------
import { createHash } from 'node:crypto'
import { EMAIL_RE } from '../../src/shared/validation.js'
import { db } from './db/index.js'
import { HttpError } from './http.js'
import { orderPaymentStatus } from './orders.js'

const invalid = (fields) => {
  if (Object.keys(fields).length) throw new HttpError(422, 'Please correct the highlighted fields.', { fields })
}
const text = (v) => String(v ?? '').trim()
const orNull = (v) => text(v) || null

// ---------------------------------------------------------------- overview

const FULFILMENT = { pending_payment: 'pending', paid: 'pending', payment_failed: 'pending', refunded: 'cancelled' }
const EVENT_NOTES = { pending_payment: 'Order placed', paid: 'Payment confirmed', payment_failed: 'Payment unsuccessful', refunded: 'Refunded' }
const METHODS = { card: 'Card', bank: 'Bank Transfer', bank_transfer: 'Bank Transfer', banktransfer: 'Bank Transfer', ussd: 'USSD' }

/** The dashboard's name for a completed payment is 'success'. */
function paymentStatusOf(o) {
  const status = orderPaymentStatus(o)
  return status === 'successful' ? 'success' : status
}

const guestId = (email) => `guest-${createHash('sha256').update(email).digest('hex').slice(0, 16)}`

function adminOrder(o, customerId) {
  const channel = o.payment?.channel
  return {
    id: o.reference,
    customerId,
    items: o.items.map((i) => ({ productId: i.id, name: i.name, sku: i.sku ?? null, unitPrice: i.price, quantity: i.qty, lineTotal: i.lineTotal })),
    subtotal: o.subtotal,
    deliveryFee: o.delivery,
    discount: 0,
    total: o.total,
    status: FULFILMENT[o.status] ?? o.status,
    paymentStatus: paymentStatusOf(o),
    paymentMethod: METHODS[channel] ?? (channel ? text(channel).replace(/_/g, ' ') : '—'),
    shipping: { address: o.shipping.address, city: o.shipping.city, state: o.shipping.state, phone: o.customer.phone },
    notes: o.shipping.instructions,
    history: o.history.map((h) => ({
      status: FULFILMENT[h.status] ?? h.status,
      at: h.at,
      by: h.by ?? 'system',
      ...(h.kind ? { kind: h.kind } : {}),
      note: h.kind === 'note' ? h.note : [EVENT_NOTES[h.status], h.note].filter(Boolean).join(' — ') || null,
    })),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt ?? o.history.at(-1)?.at ?? o.createdAt,
  }
}

export const adminProduct = (p) => ({ ...p, featured: p.bestseller })

async function settingsFor(session) {
  const [settings, profile] = await Promise.all([db.settings.get(), session.user ? db.profiles.get(session.user.id) : null])
  const strings = Object.fromEntries(['tagline', 'businessEmail', 'supportEmail', 'phone', 'whatsapp', 'address'].map((k) => [k, settings[k] ?? '']))
  return {
    ...settings,
    ...strings,
    admin: {
      name: profile?.full_name || session.user?.email?.split('@')[0] || 'Administrator',
      email: session.user?.email ?? '',
      phone: profile?.phone ?? '',
      role: 'Administrator',
    },
  }
}

const BOOKING_PAYMENT_STATUS = { paid: 'success' }

/** A booking's payment attempt, in the same shape as an order's transaction. */
const bookingPayment = (p, booking) => ({
  reference: p.reference,
  orderId: null,
  bookingId: p.bookingId,
  customerId: null,
  customerName: booking?.fullName ?? null,
  amount: p.amount,
  currency: p.currency,
  method: METHODS[p.payment?.channel] ?? (p.payment?.channel ? text(p.payment.channel).replace(/_/g, ' ') : '—'),
  provider: p.provider,
  status: BOOKING_PAYMENT_STATUS[p.status] ?? p.status,
  note: p.note,
  createdAt: p.paidAt ?? p.createdAt,
})

/** Everything the dashboard renders, in the shape its components expect. */
export async function adminStore(session) {
  const [products, categories, rawOrders, profiles, stockMovements, announcements, bookings, bookingPayments, settings] = await Promise.all([
    db.products.list(),
    db.categories.list(),
    db.orders.list(),
    db.profiles.list(),
    db.stockMovements.list(),
    db.announcements.list(),
    db.bookings.list(),
    db.bookingPayments.list(),
    settingsFor(session),
  ])

  const customers = new Map(
    profiles.map((p) => [p.id, { id: p.id, name: p.full_name || p.email?.split('@')[0] || 'Customer', email: p.email ?? '', phone: p.phone ?? '', address: '', city: '', state: '', guest: false, createdAt: p.created_at }]),
  )
  const idByEmail = new Map(profiles.filter((p) => p.email).map((p) => [p.email, p.id]))

  const bookingById = new Map(bookings.map((b) => [b.id, b]))

  // Newest first: the first order seen for a customer has their latest address.
  const orders = rawOrders.map((o) => {
    const { email, fullName, phone } = o.customer
    const id = customers.has(o.userId) ? o.userId : (idByEmail.get(email) ?? guestId(email))
    const c = customers.get(id) ?? { id, name: fullName, email, phone, address: '', city: '', state: '', guest: true, createdAt: o.createdAt }
    if (!c.address) Object.assign(c, { address: o.shipping.address, city: o.shipping.city, state: o.shipping.state })
    c.phone ||= phone
    if (c.guest) c.createdAt = o.createdAt
    customers.set(id, c)
    return adminOrder(o, id)
  })

  return {
    products: products.map(adminProduct).sort((a, b) => Date.parse(b.createdAt ?? 0) - Date.parse(a.createdAt ?? 0)),
    categories,
    // Accounts that have staff access are listed only if they have also bought something.
    customers: [...customers.values()].filter((c) => c.address || profiles.find((p) => p.id === c.id)?.role !== 'admin'),
    orders,
    bookings,
    payments: [
      // Each order has exactly one transaction, sharing its reference.
      ...orders.map((o, i) => ({
      reference: o.id,
      orderId: o.id,
      customerId: o.customerId,
      amount: o.total,
      currency: 'NGN',
      method: o.paymentMethod,
      provider: rawOrders[i].provider,
      status: o.paymentStatus,
      createdAt: rawOrders[i].paidAt ?? o.createdAt,
      })),
      ...bookingPayments.map((p) => bookingPayment(p, bookingById.get(p.bookingId))),
    ],
    stockMovements,
    announcements,
    settings,
  }
}

// ---------------------------------------------------------------- inventory

export async function adjustStock(id, body) {
  const { mode, quantity, reason = 'adjustment' } = body
  if (!['add', 'remove', 'set'].includes(mode)) throw new HttpError(422, 'Invalid stock change.')
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1_000_000 || (mode !== 'set' && quantity === 0)) {
    invalid({ quantity: 'Enter a whole number greater than 0.' })
  }
  if (!['restock', 'adjustment', 'return', 'sale'].includes(reason)) throw new HttpError(422, 'Invalid reason.')
  const product = await db.products.adjustStock(id, { mode, quantity, type: reason, note: orNull(body.note)?.slice(0, 300) ?? null })
  if (!product) throw new HttpError(404, 'This product no longer exists.')
  return adminProduct(product)
}

// ---------------------------------------------------------------- categories

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)

export async function saveCategory(body, id = null) {
  const input = { name: text(body.name), description: text(body.description) }
  const f = {}
  if (input.name.length < 2) f.name = 'Enter a category name.'
  else if (input.name.length > 80) f.name = 'Keep the name under 80 characters.'
  if (input.description.length > 500) f.description = 'Keep the description under 500 characters.'
  invalid(f)
  if (id) {
    const updated = await db.categories.update(id, input)
    if (!updated) throw new HttpError(404, 'This category no longer exists.')
    return updated
  }
  const taken = new Set((await db.categories.list()).map((c) => c.id))
  const base = slug(input.name) || 'category'
  let newId = base
  for (let i = 2; taken.has(newId); i++) newId = `${base}-${i}`
  return db.categories.create({ id: newId, ...input })
}

export async function deleteCategory(id) {
  if (!(await db.categories.remove(id))) throw new HttpError(404, 'This category no longer exists.')
}

// ---------------------------------------------------------------- announcements

const ANNOUNCEMENT_TYPES = ['new_arrival', 'discount', 'campaign', 'update']
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

const isoDate = (v) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null)

export async function saveAnnouncement(body, id = null) {
  if (id && !UUID_RE.test(id)) throw new HttpError(404, 'This announcement no longer exists.')
  // The publish switch sends only { published }.
  if (id && Object.keys(body).length === 1 && typeof body.published === 'boolean') {
    const updated = await db.announcements.update(id, { published: body.published })
    if (!updated) throw new HttpError(404, 'This announcement no longer exists.')
    return updated
  }
  const a = {
    title: text(body.title),
    message: text(body.message),
    type: body.type,
    link: orNull(body.link),
    published: Boolean(body.published),
    showOnSite: Boolean(body.showOnSite),
    startsAt: isoDate(body.startsAt),
    endsAt: isoDate(body.endsAt),
  }
  const f = {}
  if (a.title.length < 4) f.title = 'Enter a title (at least 4 characters).'
  else if (a.title.length > 90) f.title = 'Keep the title under 90 characters so it fits the site banner.'
  if (a.message.length < 10) f.message = 'Enter a description (at least 10 characters).'
  else if (a.message.length > 1000) f.message = 'Keep the description under 1000 characters.'
  if (!ANNOUNCEMENT_TYPES.includes(a.type)) f.type = 'Choose a type.'
  if (a.link && (!/^(\/|https?:\/\/)/.test(a.link) || a.link.length > 500)) f.link = 'Use a site path like /shop or a full https:// link.'
  if (a.startsAt && a.endsAt && a.endsAt < a.startsAt) f.endsAt = 'The end date must be after the start date.'
  invalid(f)
  if (!id) return db.announcements.create(a)
  const updated = await db.announcements.update(id, a)
  if (!updated) throw new HttpError(404, 'This announcement no longer exists.')
  return updated
}

export async function deleteAnnouncement(id) {
  if (!UUID_RE.test(id) || !(await db.announcements.remove(id))) throw new HttpError(404, 'This announcement no longer exists.')
}

/** What visitors may see right now. */
export async function liveAnnouncements() {
  const [settings, rows] = await Promise.all([db.settings.get(), db.announcements.list()])
  if (!settings.announcementBar) return []
  const now = Date.now()
  return rows
    .filter((a) => a.published && a.showOnSite && (!a.startsAt || Date.parse(a.startsAt) <= now) && (!a.endsAt || Date.parse(a.endsAt) >= now))
    .map(({ id, title, message, type, link }) => ({ id, title, message, type, link }))
}

// ---------------------------------------------------------------- settings

export async function updateSettings(body, session) {
  const s = {
    storeName: text(body.storeName),
    tagline: orNull(body.tagline),
    logo: orNull(body.logo),
    businessEmail: orNull(body.businessEmail),
    supportEmail: orNull(body.supportEmail),
    phone: orNull(body.phone),
    whatsapp: orNull(body.whatsapp),
    address: orNull(body.address),
    lowStockThreshold: body.lowStockThreshold,
    announcementBar: Boolean(body.announcementBar),
    announcementEmails: Boolean(body.announcementEmails),
    orderEmails: Boolean(body.orderEmails),
  }
  const admin = { name: text(body.admin?.name), phone: orNull(body.admin?.phone) }
  const f = {}
  if (s.storeName.length < 2 || s.storeName.length > 120) f.storeName = 'Enter the store name.'
  if (!EMAIL_RE.test(s.businessEmail ?? '')) f.businessEmail = 'Enter a valid email address.'
  if (s.supportEmail && !EMAIL_RE.test(s.supportEmail)) f.supportEmail = 'Enter a valid email address.'
  if (s.phone && !/^\+?[\d\s()-]{7,20}$/.test(s.phone)) f.phone = 'Enter a valid phone number.'
  if (s.logo && (!/^(https?:\/\/|\/)/.test(s.logo) || s.logo.length > 500)) f.logo = 'Upload the logo again.'
  if (!Number.isInteger(s.lowStockThreshold) || s.lowStockThreshold < 0) f.lowStockThreshold = 'Enter a whole number, 0 or more.'
  if (admin.name.length < 2 || admin.name.length > 120) f['admin.name'] = 'Enter your name.'
  if ((admin.phone?.length ?? 0) > 30) f['admin.phone'] = 'Enter a valid phone number.'
  if ((s.tagline?.length ?? 0) > 200) f.tagline = 'Keep the tagline under 200 characters.'
  if ((s.address?.length ?? 0) > 400) f.address = 'Keep the address under 400 characters.'
  invalid(f)
  await db.settings.update(s)
  if (session.user) await db.profiles.update(session.user.id, { full_name: admin.name, phone: admin.phone })
  return settingsFor(session)
}
