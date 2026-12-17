// ------------------------------------------------------------------
// Supabase (PostgreSQL) data access — used when SUPABASE_SECRET_KEY is set.
//
// The secret key bypasses Row Level Security, so this client must only ever
// be used behind the checks in index.js / lib/auth.js. It is never sent to
// the browser. Anything touching several rows at once (orders, payments,
// stock, booking slots) goes through a database function so it happens in
// one transaction — see supabase/migrations/.
// ------------------------------------------------------------------
import { createClient } from '@supabase/supabase-js'
import { holdsSlot } from '../../../src/shared/booking.js'
import { CONFIG } from '../env.js'
import { HttpError } from '../http.js'

const PAGE = 1000 // PostgREST returns at most this many rows per request

/** Reads every page of a query. `build()` must return a fresh, ordered query. */
async function fetchAll(build) {
  const out = []
  for (let from = 0; ; from += PAGE) {
    const rows = check(await build().range(from, from + PAGE - 1))
    out.push(...rows)
    if (rows.length < PAGE) return out
  }
}

/** Unwraps { data, error }; expected constraint failures become readable 409s. */
function check({ data, error }, conflicts = {}) {
  if (!error) return data
  if (conflicts[error.code]) throw new HttpError(409, conflicts[error.code])
  throw new Error(`Supabase: ${error.message}${error.code ? ` (${error.code})` : ''}`)
}

/** { camelCase: value } → { column: value }, skipping keys that are absent. */
const toRow = (map, input) => Object.fromEntries(Object.entries(map).filter(([k]) => input[k] !== undefined).map(([k, col]) => [col, input[k]]))
const fromRow = (map, row) => row && Object.fromEntries(Object.entries(map).map(([k, col]) => [k, row[col]]))

const PRODUCT = {
  id: 'id',
  sku: 'sku',
  name: 'name',
  category: 'category_id',
  size: 'size',
  shortDescription: 'short_description',
  description: 'description',
  howToUse: 'how_to_use',
  ingredients: 'ingredients',
  price: 'price',
  salePrice: 'sale_price',
  stock: 'stock',
  lowStockThreshold: 'low_stock_threshold',
  status: 'status',
  bestseller: 'bestseller',
  placeholder: 'placeholder',
  image: 'image',
  visual: 'visual',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
}
const CATEGORY = { id: 'id', name: 'name', description: 'description', createdAt: 'created_at' }
const BOOKING = {
  id: 'id',
  userId: 'user_id',
  status: 'status',
  treatmentId: 'treatment_id',
  treatmentName: 'treatment_name',
  date: 'date',
  time: 'time',
  timeWindow: 'time_window',
  fullName: 'full_name',
  email: 'email',
  phone: 'phone',
  notes: 'notes',
  price: 'price',
  paymentStatus: 'payment_status',
  paymentReference: 'payment_reference',
  paidAt: 'paid_at',
  createdAt: 'created_at',
}
const BOOKING_PAYMENT = {
  reference: 'reference',
  bookingId: 'booking_id',
  provider: 'provider',
  amount: 'amount',
  currency: 'currency',
  status: 'status',
  authorizationUrl: 'authorization_url',
  payment: 'payment',
  note: 'note',
  paidAt: 'paid_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
}
const ANNOUNCEMENT = {
  id: 'id',
  title: 'title',
  message: 'message',
  type: 'type',
  link: 'link',
  published: 'published',
  showOnSite: 'show_on_site',
  startsAt: 'starts_at',
  endsAt: 'ends_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
}
const SETTINGS = {
  storeName: 'store_name',
  tagline: 'tagline',
  logo: 'logo',
  businessEmail: 'business_email',
  supportEmail: 'support_email',
  phone: 'phone',
  whatsapp: 'whatsapp',
  address: 'address',
  currency: 'currency',
  timezone: 'timezone',
  lowStockThreshold: 'low_stock_threshold',
  announcementBar: 'announcement_bar',
  announcementEmails: 'announcement_emails',
  orderEmails: 'order_emails',
}
const MOVEMENT = { id: 'id', productId: 'product_id', type: 'type', quantity: 'quantity', reference: 'reference', note: 'note', createdAt: 'created_at' }

const product = (row) => row && { ...fromRow(PRODUCT, row), active: row.status === 'active' }

const ORDER_SELECT = '*, order_items(*), order_events(*)'
const order = (r) =>
  r && {
    reference: r.reference,
    userId: r.user_id,
    status: r.status,
    provider: r.provider,
    currency: r.currency,
    items: r.order_items
      .sort((a, b) => a.id - b.id)
      .map((i) => ({ id: i.product_ref, name: i.name, sku: i.sku, size: i.size, price: i.unit_price, qty: i.quantity, lineTotal: i.line_total })),
    subtotal: r.subtotal,
    delivery: r.delivery_fee,
    total: r.total,
    customer: { fullName: r.customer_name, email: r.customer_email, phone: r.customer_phone },
    shipping: { state: r.shipping_state, city: r.shipping_city, address: r.shipping_address, instructions: r.shipping_instructions },
    payment: r.payment,
    paidAt: r.paid_at,
    stockApplied: r.stock_applied,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    history: r.order_events
      .sort((a, b) => a.id - b.id)
      .map((e) => ({ status: e.status, at: e.created_at, by: e.actor, ...(e.kind === 'note' ? { kind: 'note' } : {}), ...(e.note ? { note: e.note } : {}) })),
  }

export function createSupabaseDb() {
  const sb = createClient(CONFIG.supabase.url, CONFIG.supabase.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, init) => fetch(url, { ...init, signal: init?.signal ?? AbortSignal.timeout(15_000) }) },
  })
  const rpc = async (fn, args) => check(await sb.rpc(fn, args))

  const orders = {
    list: async () => (await fetchAll(() => sb.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }).order('reference'))).map(order),
    /** Orders placed by this account, plus guest orders for `guestEmail` when given. */
    async listForCustomer(userId, guestEmail) {
      const own = await fetchAll(() => sb.from('orders').select(ORDER_SELECT).eq('user_id', userId).order('created_at', { ascending: false }).order('reference'))
      const guest = guestEmail
        ? await fetchAll(() => sb.from('orders').select(ORDER_SELECT).is('user_id', null).eq('customer_email', guestEmail).order('created_at', { ascending: false }).order('reference'))
        : []
      return [...own, ...guest].map(order).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    },
    /** References still awaiting payment that were created between two times, newest first. */
    listUnsettled: async (from, to) =>
      check(await sb.from('orders').select('reference').eq('status', 'pending_payment').gte('created_at', from).lte('created_at', to).order('created_at', { ascending: false }).limit(200)).map((r) => r.reference),
    get: async (reference) => order(check(await sb.from('orders').select(ORDER_SELECT).eq('reference', reference).maybeSingle())),
    create: (o) =>
      rpc('create_order', {
        p_order: {
          reference: o.reference,
          user_id: o.userId,
          provider: o.provider,
          subtotal: o.subtotal,
          delivery_fee: o.delivery,
          total: o.total,
          customer_name: o.customer.fullName,
          customer_email: o.customer.email,
          customer_phone: o.customer.phone,
          shipping_state: o.shipping.state,
          shipping_city: o.shipping.city,
          shipping_address: o.shipping.address,
          shipping_instructions: o.shipping.instructions,
          items: o.items,
        },
      }),
    /** True only for the call that actually marked it paid. */
    markPaid: (reference, payment) => rpc('mark_order_paid', { p_reference: reference, p_payment: payment }),
    /** False when the order is no longer in the `expected` status. */
    setStatus: (reference, { status, expected, note = null, actor = 'system', payment = null }) =>
      rpc('set_order_status', { p_reference: reference, p_status: status, p_expected: expected, p_note: note, p_actor: actor, p_payment: payment }),
    async addNote(reference, status, note) {
      check(await sb.from('order_events').insert({ order_reference: reference, status, kind: 'note', note, actor: 'admin' }))
    },
  }

  const products = {
    list: async () => (await fetchAll(() => sb.from('products').select('*').order('created_at').order('sku'))).map(product),
    get: async (id) => product(check(await sb.from('products').select('*').eq('id', id).maybeSingle())),
    async create(p) {
      const row = product(check(await sb.from('products').insert(toRow(PRODUCT, p)).select().single(), { 23505: 'A product with this ID already exists.', 23503: 'Unknown category.' }))
      if (row.stock > 0) check(await sb.from('stock_movements').insert({ product_id: row.id, type: 'restock', quantity: row.stock, note: 'Opening stock' }))
      return row
    },
    async update(id, { stock, ...patch }) {
      const row = toRow(PRODUCT, patch)
      if (Object.keys(row).length) check(await sb.from('products').update(row).eq('id', id), { 23503: 'Unknown category.' })
      if (stock !== undefined) await rpc('adjust_stock', { p_product_id: id, p_mode: 'set', p_quantity: stock, p_note: 'Edited in product form' })
      return products.get(id)
    },
    remove: async (id) => check(await sb.from('products').delete().eq('id', id).select('id')).length > 0,
    async adjustStock(id, { mode, quantity, type, note }) {
      const { error } = await sb.rpc('adjust_stock', { p_product_id: id, p_mode: mode, p_quantity: quantity, p_type: type, p_note: note })
      if (error?.message === 'INSUFFICIENT_STOCK') {
        throw new HttpError(422, 'Please check the quantity.', { fields: { quantity: `You can remove at most ${error.details}.` } })
      }
      check({ error })
      return products.get(id)
    },
  }

  return {
    driver: 'supabase',
    async ping() {
      check(await sb.from('store_settings').select('id').limit(1))
    },
    products,
    orders,
    categories: {
      list: async () => check(await sb.from('categories').select('*').order('sort_order').order('created_at')).map((r) => fromRow(CATEGORY, r)),
      create: async (c) => fromRow(CATEGORY, check(await sb.from('categories').insert(toRow(CATEGORY, c)).select().single(), { 23505: 'A category with this name already exists.' })),
      update: async (id, patch) =>
        fromRow(CATEGORY, check(await sb.from('categories').update(toRow(CATEGORY, patch)).eq('id', id).select().maybeSingle(), { 23505: 'A category with this name already exists.' })),
      remove: async (id) => check(await sb.from('categories').delete().eq('id', id).select('id'), { 23503: 'Move or delete the products in this category first.' }).length > 0,
    },
    stockMovements: {
      /** Most recent movements, newest first. */
      list: async (limit = 500) =>
        check(await sb.from('stock_movements').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit)).map((r) => fromRow(MOVEMENT, r)),
    },
    bookings: {
      list: async () => (await fetchAll(() => sb.from('bookings').select('*').order('created_at', { ascending: false }).order('id'))).map((r) => fromRow(BOOKING, r)),
      /** Bookings made by this account, plus guest bookings for `guestEmail` when given. */
      async listForCustomer(userId, guestEmail) {
        const mine = (filter) => fetchAll(() => filter(sb.from('bookings').select('*')).order('created_at', { ascending: false }).order('id'))
        const own = await mine((q) => q.eq('user_id', userId))
        const guest = guestEmail ? await mine((q) => q.is('user_id', null).eq('email', guestEmail)) : []
        return [...own, ...guest].map((r) => fromRow(BOOKING, r)).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      },
      get: async (id) => fromRow(BOOKING, check(await sb.from('bookings').select('*').eq('id', id).maybeSingle())),
      activeOn: async (date) =>
        check(await sb.from('bookings').select('*').eq('date', date).in('status', ['requested', 'confirmed']).not('time', 'is', null))
          .map((r) => fromRow(BOOKING, r))
          .filter((b) => holdsSlot(b)),
      /** Open bookings by the same person for the same treatment and date. */
      findSame: async ({ email, phone, treatmentId, date }) =>
        check(await sb.from('bookings').select('*').eq('email', email).eq('phone', phone).eq('treatment_id', treatmentId).eq('date', date).in('status', ['requested', 'confirmed'])).map((r) => fromRow(BOOKING, r)),
      updateDetails: async (id, { fullName, notes }) => fromRow(BOOKING, check(await sb.from('bookings').update({ full_name: fullName, notes }).eq('id', id).select().single())),
      /** False when the slot is already full. */
      create: (b, capacity) => rpc('create_booking', { p_booking: toRow(BOOKING, b), p_capacity: capacity }),
      setStatus: async (id, status) => fromRow(BOOKING, check(await sb.from('bookings').update({ status }).eq('id', id).select().maybeSingle())),
    },
    bookingPayments: {
      list: async () => (await fetchAll(() => sb.from('booking_payments').select('*').order('created_at', { ascending: false }).order('reference'))).map((r) => fromRow(BOOKING_PAYMENT, r)),
      get: async (reference) => fromRow(BOOKING_PAYMENT, check(await sb.from('booking_payments').select('*').eq('reference', reference).maybeSingle())),
      listUnsettled: async (from, to) =>
        check(await sb.from('booking_payments').select('reference').eq('status', 'pending').gte('created_at', from).lte('created_at', to).order('created_at', { ascending: false }).limit(200)).map((r) => r.reference),
      /** False when the booking is already paid. */
      add: ({ bookingId, reference, provider, authorizationUrl }) =>
        rpc('add_booking_payment', { p_booking_id: bookingId, p_reference: reference, p_provider: provider, p_authorization_url: authorizationUrl }),
      /** 'paid' only for the call that actually marked it paid; 'duplicate' | 'unchanged' otherwise. */
      markPaid: (reference, payment, capacity) => rpc('mark_booking_paid', { p_reference: reference, p_payment: payment, p_capacity: capacity }),
      setStatus: (reference, { status, note = null, payment = null }) => rpc('set_booking_payment_status', { p_reference: reference, p_status: status, p_note: note, p_payment: payment }),
    },
    webhookEvents: {
      /** A redelivered event is counted, not added again. */
      record: (e) =>
        rpc('record_webhook_event', { p_provider: e.provider, p_event_key: e.eventKey, p_event_type: e.eventType, p_reference: e.reference, p_transaction_id: e.transactionId, p_outcome: e.outcome }),
    },
    subscribers: {
      list: async () => (await fetchAll(() => sb.from('subscribers').select('*').order('created_at').order('email'))).map((r) => ({ email: r.email, createdAt: r.created_at })),
      async add(email) {
        check(await sb.from('subscribers').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true }))
      },
    },
    announcements: {
      list: async () => check(await sb.from('announcements').select('*').order('created_at', { ascending: false })).map((r) => fromRow(ANNOUNCEMENT, r)),
      create: async (a) => fromRow(ANNOUNCEMENT, check(await sb.from('announcements').insert(toRow(ANNOUNCEMENT, a)).select().single(), { 23505: 'This announcement already exists.' })),
      update: async (id, patch) => fromRow(ANNOUNCEMENT, check(await sb.from('announcements').update(toRow(ANNOUNCEMENT, patch)).eq('id', id).select().maybeSingle())),
      remove: async (id) => check(await sb.from('announcements').delete().eq('id', id).select('id')).length > 0,
    },
    settings: {
      get: async () => fromRow(SETTINGS, check(await sb.from('store_settings').select('*').single())),
      update: async (patch) => fromRow(SETTINGS, check(await sb.from('store_settings').update(toRow(SETTINGS, patch)).eq('id', true).select().single())),
    },
    profiles: {
      list: async () => fetchAll(() => sb.from('profiles').select('id, full_name, phone, email, role, created_at').order('created_at', { ascending: false }).order('id')),
      get: async (id) => check(await sb.from('profiles').select('id, full_name, phone, email, role, created_at').eq('id', id).maybeSingle()),
      async update(id, patch) {
        check(await sb.from('profiles').update(patch).eq('id', id))
      },
    },
  }
}
