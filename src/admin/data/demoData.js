// ------------------------------------------------------------------
// ⚠️  DEMONSTRATION DATA — NOT REAL CUSTOMERS, ORDERS OR PAYMENTS.
//
// Generates a realistic, deterministic data set for the admin dashboard
// so every screen can be designed and tested end-to-end before the real
// backend (e.g. Supabase) is connected. Nothing here is a real person or
// a real transaction; payment references are prefixed `DEMO-`.
//
// Shapes intentionally match the tables the backend is expected to have:
//   products, categories, customers, orders (+ order_items, order_history),
//   payments, stock_movements, announcements, store_settings.
// Derived figures (customer totals, stock status, revenue) are NOT stored
// — they are computed in `lib/selectors.js`, as a database view would.
// ------------------------------------------------------------------

import { DEFAULT_CATEGORIES, DEFAULT_LOW_STOCK_THRESHOLD } from '../config/constants'

export const DEMO_DATA_VERSION = 1

/** Small seeded PRNG so the demo data is identical on every first load. */
function mulberry32(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 86_400_000

// name, category, price, salePrice, stock, threshold, popularity weight, vessel, tint, size
const PRODUCT_ROWS = [
  ['Radiance Vitamin C Serum', 'serums', 38000, 34500, 42, 10, 10, 'dropper', '#efe3cc', '30 ml'],
  ['Hyaluronic Hydration Serum', 'serums', 32000, null, 28, 10, 8, 'dropper', '#d9e5dc', '30 ml'],
  ['Niacinamide 10% Balancing Serum', 'serums', 29500, null, 6, 10, 7, 'dropper', '#e9f0ea', '30 ml'],
  ['Retinol Night Renewal Serum', 'serums', 41000, null, 0, 8, 5, 'dropper', '#e6d3b8', '30 ml'],
  ['Gentle Hydrating Cleanser', 'cleansers', 18000, null, 55, 12, 9, 'pump', '#d9e5dc', '150 ml'],
  ['Clarifying Foaming Wash', 'cleansers', 21500, 19000, 31, 12, 6, 'tube', '#e9f0ea', '200 ml'],
  ['Silk Cleansing Balm', 'cleansers', 26000, null, 4, 8, 4, 'jar', '#efe3cc', '100 g'],
  ['Barrier Repair Moisturiser', 'moisturisers', 34000, null, 37, 10, 9, 'jar', '#efe3cc', '50 ml'],
  ['Oil-Free Gel Moisturiser', 'moisturisers', 27000, null, 19, 10, 6, 'jar', '#d9e5dc', '50 ml'],
  ['Ceramide Night Cream', 'moisturisers', 39500, 35000, 8, 10, 4, 'jar', '#e6d3b8', '50 ml'],
  ['Invisible Daily Sunscreen SPF 50', 'sunscreen', 25000, null, 64, 15, 10, 'tube', '#efe3cc', '50 ml'],
  ['Tinted Mineral Sunscreen SPF 40', 'sunscreen', 28000, null, 12, 10, 5, 'pump', '#e6d3b8', '40 ml'],
  ['Sheer Sun Fluid SPF 30', 'sunscreen', 22500, null, 0, 10, 3, 'tube', '#e9f0ea', '50 ml'],
  ['Brightening Peel Pads', 'facial-treatments', 31000, null, 22, 8, 5, 'jar', '#e9f0ea', '30 pads'],
  ['Overnight Renewal Mask', 'facial-treatments', 36000, null, 9, 8, 4, 'jar', '#d9e5dc', '75 ml'],
  ['Purifying Clay Mask', 'facial-treatments', 24000, 21000, 26, 8, 4, 'tube', '#efe3cc', '100 ml'],
  ['Daily Skin Ritual Set', 'skincare', 85000, 76500, 14, 5, 5, 'bottle', '#efe3cc', '4-piece set'],
  ['Gentle Exfoliating Toner', 'skincare', 24000, null, 33, 10, 6, 'bottle', '#e9f0ea', '120 ml'],
  ['Calming Essence Mist', 'skincare', 19500, null, 3, 10, 3, 'bottle', '#d9e5dc', '100 ml'],
  ['Smoothing Body Lotion', 'body-care', 22000, null, 40, 12, 5, 'pump', '#efe3cc', '250 ml'],
  ['Even Tone Body Serum', 'body-care', 33000, null, 17, 10, 4, 'pump', '#e6d3b8', '200 ml'],
  ['Polishing Body Scrub', 'body-care', 20000, 17500, 0, 10, 3, 'jar', '#d9e5dc', '250 g'],
  ['Jade Facial Roller', 'beauty-essentials', 15000, null, 21, 5, 2, 'bottle', '#d9e5dc', '1 unit'],
  ['Silk Sleep Pillowcase', 'beauty-essentials', 27500, null, 11, 5, 2, 'bottle', '#efe3cc', 'Queen'],
]

const DESCRIPTIONS = {
  serums: 'A lightweight, fast-absorbing serum formulated to target specific skin concerns. Layers beautifully under moisturiser and sunscreen.',
  cleansers: 'A gentle cleanser that lifts away impurities, excess oil and sunscreen without stripping the skin barrier.',
  moisturisers: 'A comforting moisturiser that delivers long-lasting hydration and supports a healthy, resilient skin barrier.',
  sunscreen: 'Broad-spectrum daily protection with an elegant, no-white-cast finish suited to melanin-rich skin.',
  'facial-treatments': 'A professional-inspired treatment for at-home use that leaves skin smoother, brighter and refreshed.',
  skincare: 'A thoughtfully formulated skincare essential designed to fit seamlessly into any routine.',
  'body-care': 'Indulgent body care that softens, smooths and evens the look of skin from neck to toe.',
  'beauty-essentials': 'A finishing touch for a considered self-care ritual.',
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const FIRST = ['Adaeze', 'Chiamaka', 'Folake', 'Temitope', 'Ngozi', 'Amaka', 'Funmilayo', 'Bisola', 'Zainab', 'Aisha', 'Ifeoma', 'Kemi', 'Tolu', 'Halima', 'Uchenna', 'Yetunde', 'Damilola', 'Ebere', 'Simi', 'Nkechi', 'Oluwaseun', 'Chidinma', 'Hauwa', 'Morenike', 'Ijeoma', 'Bukola', 'Fatima', 'Kelechi', 'Ronke', 'Obiageli', 'Tobi', 'Chioma', 'Precious', 'Blessing', 'Ada', 'Mariam', 'Olamide', 'Rukayat', 'Somto', 'Eniola', 'Tunde', 'Emeka', 'David', 'Ibrahim', 'Kunle', 'Segun', 'Chinedu', 'Victor']
const LAST = ['Okafor', 'Adeyemi', 'Balogun', 'Eze', 'Nwosu', 'Bello', 'Okonkwo', 'Adebayo', 'Mohammed', 'Ogunleye', 'Obi', 'Afolabi', 'Abubakar', 'Chukwu', 'Ibrahim', 'Olawale', 'Nnamdi', 'Akinola', 'Usman', 'Onyeka', 'Lawal', 'Ekwueme', 'Danjuma', 'Oyelaran']
const LOCATIONS = [
  ['Lekki Phase 1', 'Lagos', 'Lagos'], ['Ikeja GRA', 'Lagos', 'Lagos'], ['Victoria Island', 'Lagos', 'Lagos'], ['Yaba', 'Lagos', 'Lagos'], ['Surulere', 'Lagos', 'Lagos'],
  ['Wuse 2', 'Abuja', 'FCT – Abuja'], ['Maitama', 'Abuja', 'FCT – Abuja'], ['Gwarinpa', 'Abuja', 'FCT – Abuja'],
  ['GRA Phase 2', 'Port Harcourt', 'Rivers'], ['Bodija', 'Ibadan', 'Oyo'], ['Independence Layout', 'Enugu', 'Enugu'], ['GRA', 'Benin City', 'Edo'], ['Asokoro', 'Abuja', 'FCT – Abuja'],
]
const STREETS = ['Admiralty Way', 'Adeola Odeku Street', 'Aminu Kano Crescent', 'Herbert Macaulay Way', 'Awolowo Road', 'Ademola Adetokunbo Crescent', 'Rumuola Road', 'Ring Road', 'Ogui Road', 'Isaac John Street']

export function createDemoData(now = Date.now()) {
  const rand = mulberry32(20261209)
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const between = (a, b) => a + Math.floor(rand() * (b - a + 1))
  const iso = (t) => new Date(t).toISOString()

  // ---------------- products ----------------
  const products = PRODUCT_ROWS.map(([name, category, price, salePrice, stock, threshold, weight, shape, tint, size], i) => {
    const createdAt = now - (200 - i * 4) * DAY
    return {
      id: slug(name),
      sku: `PSA-${String(1001 + i)}`,
      name,
      shortDescription: DESCRIPTIONS[category].split('.')[0] + '.',
      description: DESCRIPTIONS[category],
      category,
      price,
      salePrice,
      stock,
      lowStockThreshold: threshold ?? DEFAULT_LOW_STOCK_THRESHOLD,
      status: i === 23 ? 'draft' : 'active',
      featured: weight >= 9,
      size,
      image: null,
      visual: { shape, tint },
      popularity: weight,
      createdAt: iso(createdAt),
      updatedAt: iso(createdAt + 3 * DAY),
    }
  })
  const sellable = products.filter((p) => p.status === 'active')
  const weighted = sellable.flatMap((p) => Array(p.popularity).fill(p))

  // ---------------- customers ----------------
  const customers = FIRST.map((first, i) => {
    const last = LAST[(i * 7) % LAST.length]
    const [area, city, state] = LOCATIONS[(i * 5) % LOCATIONS.length]
    const createdAt = now - Math.floor(195 * DAY * (1 - (i / FIRST.length) ** 1.15)) - between(0, 20) * 3_600_000
    return {
      id: `cus_${String(i + 1).padStart(4, '0')}`,
      name: `${first} ${last}`,
      email: `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '') + '@example.com',
      phone: `+234 ${pick(['803', '806', '813', '816', '703', '706', '809', '815', '905'])} ${between(100, 999)} ${between(1000, 9999)}`,
      address: `${between(2, 48)} ${pick(STREETS)}, ${area}`,
      city,
      state,
      createdAt: iso(createdAt),
    }
  })

  // ---------------- orders + payments ----------------
  const orders = []
  const payments = []
  let seq = 10200
  for (let d = 180; d >= 0; d--) {
    const dayStart = now - d * DAY
    const date = new Date(dayStart)
    const weekend = date.getDay() === 5 || date.getDay() === 6
    const expected = 0.9 + 2.1 * ((180 - d) / 180) + (weekend ? 0.8 : 0)
    const count = Math.max(0, Math.round(expected + (rand() - 0.5) * 2.4))
    for (let k = 0; k < count; k++) {
      const createdAt = d === 0 ? now - between(5, 600) * 60_000 : dayStart - between(0, 23 * 60) * 60_000
      const eligible = customers.filter((c) => Date.parse(c.createdAt) < createdAt)
      if (!eligible.length) continue
      // Returning customers are favoured, like a real store.
      const customer = eligible[Math.floor(eligible.length * rand() ** 1.6)]
      const lines = new Map()
      const nItems = rand() < 0.55 ? 1 : rand() < 0.8 ? 2 : 3
      for (let n = 0; n < nItems; n++) {
        const p = pick(weighted)
        const prev = lines.get(p.id)
        lines.set(p.id, { productId: p.id, name: p.name, sku: p.sku, unitPrice: p.salePrice ?? p.price, quantity: (prev?.quantity ?? 0) + (rand() < 0.15 ? 2 : 1) })
      }
      const items = [...lines.values()].map((l) => ({ ...l, lineTotal: l.unitPrice * l.quantity }))
      const subtotal = items.reduce((s, l) => s + l.lineTotal, 0)
      const deliveryFee = customer.state === 'Lagos' ? 3000 : 5000
      const total = subtotal + deliveryFee

      const ageDays = (now - createdAt) / DAY
      const r = rand()
      let status
      let paymentStatus
      if (ageDays > 9) {
        status = r < 0.9 ? 'delivered' : 'cancelled'
      } else if (ageDays > 4) {
        status = r < 0.55 ? 'delivered' : r < 0.93 ? 'shipped' : 'cancelled'
      } else if (ageDays > 1.5) {
        status = r < 0.5 ? 'shipped' : r < 0.85 ? 'processing' : 'pending'
      } else {
        status = r < 0.45 ? 'pending' : 'processing'
      }
      if (status === 'cancelled') paymentStatus = rand() < 0.55 ? 'refunded' : 'failed'
      else if (status === 'pending') paymentStatus = rand() < 0.6 ? 'pending' : 'success'
      else paymentStatus = 'success'

      const id = `PSA-${++seq}`
      const history = [{ status: 'pending', at: iso(createdAt), note: 'Order placed', by: 'customer' }]
      const step = (s, hours, note) => history.push({ status: s, at: iso(Math.min(now, createdAt + hours * 3_600_000)), note, by: 'admin' })
      if (['processing', 'shipped', 'delivered'].includes(status)) step('processing', between(1, 6), 'Payment confirmed, preparing order')
      if (['shipped', 'delivered'].includes(status)) step('shipped', between(20, 40), 'Handed to courier')
      if (status === 'delivered') step('delivered', between(60, 110), 'Delivered to customer')
      if (status === 'cancelled') step('cancelled', between(2, 30), paymentStatus === 'refunded' ? 'Cancelled at customer request — refunded' : 'Payment failed')

      const method = pick(['Card', 'Card', 'Card', 'Bank Transfer', 'Bank Transfer', 'USSD'])
      const provider = rand() < 0.65 ? 'paystack' : 'flutterwave'
      orders.push({
        id,
        customerId: customer.id,
        items,
        subtotal,
        deliveryFee,
        discount: 0,
        total,
        status,
        paymentStatus,
        paymentMethod: method,
        shipping: { address: customer.address, city: customer.city, state: customer.state, phone: customer.phone },
        notes: rand() < 0.12 ? pick(['Please call before delivery.', 'Gift — please do not include receipt.', 'Leave with the estate security if unavailable.']) : null,
        history,
        createdAt: iso(createdAt),
        updatedAt: history.at(-1).at,
      })

      // Failed attempts before a successful retry make the payments view realistic.
      if (paymentStatus === 'success' && rand() < 0.06) {
        payments.push(makePayment({ order: { id, customerId: customer.id, total }, status: 'failed', method, provider, at: createdAt - 4 * 60_000, rand }))
      }
      payments.push(makePayment({ order: { id, customerId: customer.id, total }, status: paymentStatus, method, provider, at: createdAt + 60_000, rand }))
    }
  }

  // ---------------- stock movements (last 30 days) ----------------
  const stockMovements = []
  for (const o of orders) {
    if (now - Date.parse(o.createdAt) > 30 * DAY || o.status === 'cancelled') continue
    for (const l of o.items) {
      stockMovements.push({ id: `mv_${stockMovements.length + 1}`, productId: l.productId, type: 'sale', quantity: -l.quantity, reference: o.id, note: null, createdAt: o.createdAt })
    }
  }
  sellable.forEach((p, i) => {
    if (i % 3 !== 0) return
    stockMovements.push({ id: `mv_${stockMovements.length + 1}`, productId: p.id, type: 'restock', quantity: between(12, 36), reference: `PO-${2400 + i}`, note: 'Supplier delivery', createdAt: iso(now - between(2, 28) * DAY) })
  })
  stockMovements.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

  // ---------------- announcements ----------------
  const announcements = [
    { id: 'ann_1', title: 'New Arrival: Retinol Night Renewal Serum', message: 'Our most requested launch is here. Wake up to smoother, more radiant skin.', type: 'new_arrival', published: true, showOnSite: true, link: '/shop', startsAt: iso(now - 6 * DAY), endsAt: iso(now + 24 * DAY), createdAt: iso(now - 7 * DAY), updatedAt: iso(now - 6 * DAY) },
    { id: 'ann_2', title: 'December Glow Sale — 10% off serums', message: 'Selected serums are 10% off until the end of the month. No code needed.', type: 'discount', published: true, showOnSite: true, link: '/shop', startsAt: iso(now - 2 * DAY), endsAt: iso(now + 22 * DAY), createdAt: iso(now - 3 * DAY), updatedAt: iso(now - 2 * DAY) },
    { id: 'ann_3', title: 'Free delivery in Lagos over ₦100,000', message: 'Enjoy complimentary delivery on Lagos orders above ₦100,000 this festive season.', type: 'campaign', published: false, showOnSite: true, link: null, startsAt: iso(now + 5 * DAY), endsAt: iso(now + 35 * DAY), createdAt: iso(now - 1 * DAY), updatedAt: iso(now - 1 * DAY) },
    { id: 'ann_4', title: 'Holiday opening hours', message: 'The clinic will be closed on 25th–26th December. Online orders ship from 27th December.', type: 'update', published: false, showOnSite: false, link: null, startsAt: null, endsAt: null, createdAt: iso(now - 12 * DAY), updatedAt: iso(now - 12 * DAY) },
  ]

  const settings = {
    storeName: 'PremiumSkin Aesthetic',
    tagline: 'Where Skin Confidence Meets Exceptional Care.',
    logo: null,
    businessEmail: 'hello@premiumskin.example',
    supportEmail: 'support@premiumskin.example',
    phone: '+234 708 559 3686',
    whatsapp: '+234 708 559 3686',
    address: 'Lekki Phase 1, Lagos, Nigeria',
    currency: 'NGN',
    timezone: 'Africa/Lagos',
    lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
    announcementBar: true,
    announcementEmails: false,
    orderEmails: true,
    admin: { name: 'Store Administrator', email: 'admin@premiumskin.demo', phone: '+234 708 559 3686', role: 'Owner' },
  }

  return {
    version: DEMO_DATA_VERSION,
    generatedAt: iso(now),
    categories: DEFAULT_CATEGORIES.map((c, i) => ({ ...c, createdAt: iso(now - (210 - i) * DAY) })),
    products: products.map(({ popularity: _popularity, ...p }) => p),
    customers,
    orders: orders.reverse(),
    payments: payments.reverse(),
    stockMovements,
    announcements,
    settings,
    readNotifications: [],
  }
}

function makePayment({ order, status, method, provider, at, rand }) {
  const ref = Array.from({ length: 10 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(rand() * 32)]).join('')
  return {
    reference: `DEMO-${provider === 'paystack' ? 'PSK' : 'FLW'}-${ref}`,
    orderId: order.id,
    customerId: order.customerId,
    amount: order.total,
    currency: 'NGN',
    method,
    provider,
    status,
    demo: true,
    createdAt: new Date(at).toISOString(),
  }
}
