// ------------------------------------------------------------------
// JSON-file data access — the fallback while SUPABASE_SECRET_KEY is not set,
// and what the automated tests run against. Same interface as supabase.js.
// Suitable for local development or one small server, not for production.
// ------------------------------------------------------------------
import { randomUUID } from 'node:crypto'
import { PRODUCT_CATEGORIES, SEED_PRODUCTS } from '../../../src/shared/products.js'
import { holdsSlot } from '../../../src/shared/booking.js'
import { SITE, WHATSAPP_DISPLAY } from '../../../src/config/site.js'
import { collection } from '../store.js'
import { HttpError } from '../http.js'

const now = () => new Date().toISOString()
const copy = (v) => (v == null ? null : structuredClone(v))
const newestFirst = (rows) => copy(rows).reverse()

// Files written before statuses existed only have `active`.
const product = (p) => {
  if (!p) return null
  const status = p.status ?? (p.active ? 'active' : 'draft')
  return { sku: null, salePrice: null, lowStockThreshold: 10, createdAt: null, updatedAt: null, ...copy(p), status, active: status === 'active' }
}

// Files written before online booking payments lack the payment fields.
const booking = (b) => (b ? { userId: null, price: null, paymentStatus: 'not_required', paymentReference: null, paidAt: null, ...copy(b) } : null)
const UNSETTLED = ['pending', 'failed', 'cancelled']

export function createFileDb() {
  const productRows = collection('products', { seed: () => structuredClone(SEED_PRODUCTS) })
  const categoryRows = collection('categories', { seed: () => PRODUCT_CATEGORIES.map((c) => ({ id: c.id, name: c.label, description: '', createdAt: now() })) })
  const orderRows = collection('orders', { key: 'reference' })
  const bookingRows = collection('bookings')
  const bookingPaymentRows = collection('booking_payments', { key: 'reference' })
  const webhookRows = collection('webhook_events', { key: 'eventKey' })
  const subscriberRows = collection('subscribers', { key: 'email' })
  const announcementRows = collection('announcements')
  const movementRows = collection('stock_movements')
  const settingRows = collection('settings', {
    seed: () => [
      {
        id: 'store',
        storeName: SITE.name,
        tagline: SITE.tagline,
        logo: null,
        businessEmail: null,
        supportEmail: null,
        phone: WHATSAPP_DISPLAY,
        whatsapp: WHATSAPP_DISPLAY,
        address: null,
        currency: 'NGN',
        timezone: 'Africa/Lagos',
        lowStockThreshold: 10,
        announcementBar: true,
        announcementEmails: false,
        orderEmails: true,
      },
    ],
  })

  const move = (productId, type, quantity, { reference = null, note = null } = {}) =>
    movementRows.mutate((rows) => rows.push({ id: randomUUID(), productId, type, quantity, reference, note, createdAt: now() }))

  /** Applies `fn(currentStock) → newStock` and records the difference. */
  async function changeStock(id, fn, type, details) {
    let delta = 0
    const found = await productRows.mutate((rows) => {
      const p = rows.find((r) => r.id === id)
      if (!p) return false
      const next = fn(p.stock)
      delta = next - p.stock
      p.stock = next
      p.updatedAt = now()
      return true
    })
    if (delta) await move(id, type, delta, details)
    return found
  }

  const patchRow = (col, id, patch) =>
    col.mutate((rows) => {
      const r = rows.find((x) => x.id === id)
      if (!r) return null
      Object.assign(r, patch)
      return copy(r)
    })
  const removeRow = (col, id) =>
    col.mutate((rows) => {
      const i = rows.findIndex((x) => x.id === id)
      if (i >= 0) rows.splice(i, 1)
      return i >= 0
    })

  const orders = {
    list: async () => newestFirst(orderRows.all()),
    listForCustomer: async (userId, guestEmail) => newestFirst(orderRows.filter((o) => o.userId === userId || (guestEmail && !o.userId && o.customer.email === guestEmail))),
    get: async (reference) => copy(orderRows.get(reference)),
    /** References still awaiting payment that were created between two times, newest first. */
    listUnsettled: async (from, to) => newestFirst(orderRows.filter((o) => o.status === 'pending_payment' && o.createdAt >= from && o.createdAt <= to)).map((o) => o.reference).slice(0, 200),
    create: async (o) => {
      await orderRows.mutate((rows) => rows.push(copy(o)))
    },
    async markPaid(reference, payment) {
      const paid = await orderRows.mutate((rows) => {
        const o = rows.find((r) => r.reference === reference)
        if (!o || !['pending_payment', 'payment_failed'].includes(o.status)) return null
        const needsStock = !o.stockApplied
        Object.assign(o, { status: 'paid', paidAt: now(), payment, stockApplied: true, updatedAt: now() })
        o.history.push({ status: 'paid', at: o.paidAt, by: 'system' })
        return { items: needsStock ? copy(o.items) : [] }
      })
      if (!paid) return false
      for (const i of paid.items) await changeStock(i.id, (s) => Math.max(0, s - i.qty), 'sale', { reference })
      return true
    },
    async setStatus(reference, { status, expected, note = null, actor = 'system', payment = null }) {
      const result = await orderRows.mutate((rows) => {
        const o = rows.find((r) => r.reference === reference)
        if (!o || o.status !== expected) return null
        if (o.status !== status) o.history.push({ status, at: now(), by: actor, ...(note ? { note } : {}) })
        const restock = ['cancelled', 'refunded'].includes(status) && o.stockApplied && ['paid', 'processing'].includes(o.status)
        Object.assign(o, { status, updatedAt: now() }, payment ? { payment } : {}, restock ? { stockApplied: false } : {})
        return { restock }
      })
      if (!result) return false
      if (result.restock) {
        const sold = movementRows.filter((m) => m.reference === reference && m.type === 'sale')
        for (const m of sold) await changeStock(m.productId, (s) => s - m.quantity, 'return', { reference, note: `Order ${status}` })
      }
      return true
    },
    addNote: (reference, status, note) =>
      orderRows.mutate((rows) => {
        rows.find((r) => r.reference === reference)?.history.push({ status, at: now(), by: 'admin', kind: 'note', note })
      }),
  }

  const products = {
    list: async () => productRows.all().map(product),
    get: async (id) => product(productRows.get(id)),
    async create(p) {
      await productRows.mutate((rows) => {
        if (rows.some((r) => r.id === p.id)) throw new HttpError(409, 'A product with this ID already exists.')
        const maxSku = Math.max(1000, ...rows.map((r) => Number(r.sku?.split('-')[1]) || 0))
        rows.push({ sku: `PSA-${maxSku + 1}`, ...copy(p), createdAt: now(), updatedAt: now() })
      })
      if (p.stock > 0) await move(p.id, 'restock', p.stock, { note: 'Opening stock' })
      return products.get(p.id)
    },
    async update(id, { stock, ...patch }) {
      await patchRow(productRows, id, { ...patch, updatedAt: now() })
      if (stock !== undefined) await changeStock(id, () => stock, 'adjustment', { note: 'Edited in product form' })
      return products.get(id)
    },
    remove: (id) => removeRow(productRows, id),
    async adjustStock(id, { mode, quantity, type, note }) {
      await changeStock(
        id,
        (s) => {
          const next = mode === 'set' ? quantity : mode === 'add' ? s + quantity : s - quantity
          if (next < 0) throw new HttpError(422, 'Please check the quantity.', { fields: { quantity: `You can remove at most ${s}.` } })
          return next
        },
        type,
        { note },
      )
      return products.get(id)
    },
  }

  const assertUniqueName = (rows, name, exceptId) => {
    if (rows.some((c) => c.id !== exceptId && c.name.toLowerCase() === name.toLowerCase())) throw new HttpError(409, 'A category with this name already exists.')
  }

  return {
    driver: 'file',
    ping: async () => {},
    products,
    orders,
    categories: {
      list: async () => copy(categoryRows.all()),
      create: (c) =>
        categoryRows.mutate((rows) => {
          assertUniqueName(rows, c.name)
          const row = { description: '', ...c, createdAt: now() }
          rows.push(row)
          return copy(row)
        }),
      update: (id, patch) =>
        categoryRows.mutate((rows) => {
          const r = rows.find((c) => c.id === id)
          if (!r) return null
          if (patch.name) assertUniqueName(rows, patch.name, id)
          return copy(Object.assign(r, patch))
        }),
      async remove(id) {
        if (productRows.find((p) => p.category === id)) throw new HttpError(409, 'Move or delete the products in this category first.')
        return removeRow(categoryRows, id)
      },
    },
    stockMovements: { list: async (limit = 500) => newestFirst(movementRows.all()).slice(0, limit) },
    bookings: {
      list: async () => newestFirst(bookingRows.all()).map(booking),
      listForCustomer: async (userId, guestEmail) =>
        newestFirst(bookingRows.filter((b) => b.userId === userId || (guestEmail && !b.userId && b.email === guestEmail))).map(booking),
      get: async (id) => booking(bookingRows.get(id)),
      activeOn: async (date) => bookingRows.filter((b) => b.date === date && b.time).map(booking).filter((b) => holdsSlot(b)),
      /** Open bookings by the same person for the same treatment and date. */
      findSame: async ({ email, phone, treatmentId, date }) =>
        bookingRows
          .filter((b) => b.email === email && b.phone === phone && b.treatmentId === treatmentId && b.date === date && ['requested', 'confirmed'].includes(b.status))
          .map(booking),
      updateDetails: async (id, { fullName, notes }) => booking(await patchRow(bookingRows, id, { fullName, notes })),
      create: (b, capacity) =>
        bookingRows.mutate((rows) => {
          if (b.time && rows.map(booking).filter((r) => r.date === b.date && r.time === b.time && holdsSlot(r)).length >= capacity) return false
          rows.push(copy(b))
          return true
        }),
      setStatus: async (id, status) => booking(await patchRow(bookingRows, id, { status })),
    },
    // Mirrors the database functions in supabase/migrations/20261214000000_booking_payments.sql.
    bookingPayments: {
      list: async () => newestFirst(bookingPaymentRows.all()),
      get: async (reference) => copy(bookingPaymentRows.get(reference)),
      listUnsettled: async (from, to) => newestFirst(bookingPaymentRows.filter((p) => p.status === 'pending' && p.createdAt >= from && p.createdAt <= to)).map((p) => p.reference).slice(0, 200),
      async add({ bookingId, reference, provider, authorizationUrl }) {
        const b = booking(bookingRows.get(bookingId))
        if (!b || !UNSETTLED.includes(b.paymentStatus)) return false
        await bookingPaymentRows.mutate((rows) =>
          rows.push({ reference, bookingId, provider, amount: b.price, currency: 'NGN', status: 'pending', authorizationUrl, payment: null, note: null, paidAt: null, createdAt: now(), updatedAt: now() }),
        )
        await patchRow(bookingRows, bookingId, { paymentReference: reference, paymentStatus: 'pending' })
        return true
      },
      async markPaid(reference, payment, capacity) {
        const paidAt = now()
        const result = await bookingPaymentRows.mutate((rows) => {
          const p = rows.find((r) => r.reference === reference)
          if (!p || !UNSETTLED.includes(p.status)) return { outcome: 'unchanged' }
          const duplicate = rows.some((r) => r.bookingId === p.bookingId && r.status === 'paid')
          Object.assign(p, { status: duplicate ? 'review' : 'paid', payment, paidAt, updatedAt: paidAt, note: duplicate ? 'Duplicate payment: this booking was already paid. Refund due.' : null })
          return { outcome: duplicate ? 'duplicate' : 'paid', bookingId: p.bookingId }
        })
        if (result.outcome !== 'paid') return result.outcome
        await bookingRows.mutate((rows) => {
          const b = rows.find((r) => r.id === result.bookingId)
          const others = rows.map(booking).filter((r) => r.id !== b.id && r.date === b.date && r.time === b.time && ['requested', 'confirmed'].includes(r.status) && !UNSETTLED.includes(r.paymentStatus))
          const confirm = b.time && b.status === 'requested' && others.length < capacity
          Object.assign(b, { paymentStatus: 'paid', paymentReference: reference, paidAt }, confirm ? { status: 'confirmed' } : {})
        })
        return 'paid'
      },
      async setStatus(reference, { status, note = null, payment = null }) {
        const bookingId = await bookingPaymentRows.mutate((rows) => {
          const p = rows.find((r) => r.reference === reference)
          if (!p || !UNSETTLED.includes(p.status)) return null
          Object.assign(p, { status, note, updatedAt: now() }, payment ? { payment } : {})
          return p.bookingId
        })
        if (!bookingId) return false
        await bookingRows.mutate((rows) => {
          const b = rows.find((r) => r.id === bookingId)
          if (UNSETTLED.includes(b.paymentStatus) && (b.paymentReference === reference || status === 'review')) Object.assign(b, { paymentStatus: status, paymentReference: reference })
        })
        return true
      },
    },
    // Mirrors record_webhook_event() in supabase/migrations/20261214000100_webhook_events.sql.
    webhookEvents: {
      record: (e) =>
        webhookRows.mutate((rows) => {
          const seen = rows.find((r) => r.provider === e.provider && r.eventKey === e.eventKey)
          if (!seen) rows.push({ ...e, attempts: 1, createdAt: now(), updatedAt: now() })
          else Object.assign(seen, { attempts: seen.attempts + 1, updatedAt: now(), outcome: seen.outcome === 'processed' ? seen.outcome : e.outcome })
        }),
    },
    subscribers: {
      list: async () => copy(subscriberRows.all()),
      add: (email) =>
        subscriberRows.mutate((rows) => {
          if (!rows.some((r) => r.email === email)) rows.push({ email, createdAt: now() })
        }),
    },
    announcements: {
      list: async () => newestFirst(announcementRows.all()),
      create: (a) =>
        announcementRows.mutate((rows) => {
          const row = { id: randomUUID(), ...copy(a), createdAt: now(), updatedAt: now() }
          rows.push(row)
          return copy(row)
        }),
      update: (id, patch) => patchRow(announcementRows, id, { ...patch, updatedAt: now() }),
      remove: (id) => removeRow(announcementRows, id),
    },
    settings: {
      get: async () => {
        const { id: _id, ...s } = copy(settingRows.get('store'))
        return s
      },
      update: async (patch) => {
        const { id: _id, ...s } = await patchRow(settingRows, 'store', patch)
        return s
      },
    },
    // Accounts live in Supabase Auth; there is nothing to list without it.
    profiles: { list: async () => [], get: async () => null, update: async () => {} },
  }
}
