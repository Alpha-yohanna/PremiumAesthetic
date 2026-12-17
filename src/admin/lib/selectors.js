// ------------------------------------------------------------------
// Derived data — the frontend equivalent of database views.
// Pure functions: (raw tables, filters) → figures the UI renders.
// ------------------------------------------------------------------

import { DAY, bucketFor, inRange, startOfDay } from './dates'
import { formatNaira } from './format'

/** 'in_stock' | 'low_stock' | 'out_of_stock' — computed, never stored. */
export function stockStatus(product) {
  if (product.stock <= 0) return 'out_of_stock'
  if (product.stock <= product.lowStockThreshold) return 'low_stock'
  return 'in_stock'
}

/** Price the customer actually pays. */
export const effectivePrice = (p) => (p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price)

/** Only paid, non-cancelled orders count as revenue. */
export const isRevenueOrder = (o) => o.paymentStatus === 'success' && o.status !== 'cancelled'

export function customerStats(orders) {
  const stats = {}
  for (const o of orders) {
    const s = (stats[o.customerId] ??= { orderCount: 0, totalSpent: 0, lastOrderAt: null })
    s.orderCount++
    if (isRevenueOrder(o)) s.totalSpent += o.total
    if (!s.lastOrderAt || o.createdAt > s.lastOrderAt) s.lastOrderAt = o.createdAt
  }
  return stats
}

export function productSales(orders, range) {
  const sales = {}
  for (const o of orders) {
    if (!isRevenueOrder(o) || (range && !inRange(o.createdAt, range))) continue
    for (const l of o.items) {
      const s = (sales[l.productId] ??= { units: 0, revenue: 0, orders: 0 })
      s.units += l.quantity
      s.revenue += l.lineTotal
      s.orders++
    }
  }
  return sales
}

export function bestSellers(products, orders, range, limit = 5) {
  const sales = productSales(orders, range)
  return products
    .map((p) => ({ product: p, ...(sales[p.id] ?? { units: 0, revenue: 0, orders: 0 }) }))
    .filter((r) => r.units > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
}

function summarise(orders, range) {
  const inside = orders.filter((o) => inRange(o.createdAt, range))
  const paid = inside.filter(isRevenueOrder)
  const revenue = paid.reduce((s, o) => s + o.total, 0)
  return { orders: inside.length, revenue, paidOrders: paid.length, aov: paid.length ? revenue / paid.length : 0 }
}

const change = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : cur ? 100 : 0)

export function dashboardKpis(data, range) {
  const cur = summarise(data.orders, range)
  const prev = summarise(data.orders, range.previous)
  const newCustomers = data.customers.filter((c) => inRange(c.createdAt, range)).length
  const prevCustomers = data.customers.filter((c) => inRange(c.createdAt, range.previous)).length
  return {
    revenue: cur.revenue,
    revenueChange: change(cur.revenue, prev.revenue),
    orders: cur.orders,
    ordersChange: change(cur.orders, prev.orders),
    aov: cur.aov,
    aovChange: change(cur.aov, prev.aov),
    newCustomers,
    customersChange: change(newCustomers, prevCustomers),
    totalCustomers: data.customers.length,
    totalProducts: data.products.length,
    activeProducts: data.products.filter((p) => p.status === 'active').length,
    pendingOrders: data.orders.filter((o) => o.status === 'pending').length,
    processingOrders: data.orders.filter((o) => o.status === 'processing').length,
    lowStock: data.products.filter((p) => stockStatus(p) === 'low_stock').length,
    outOfStock: data.products.filter((p) => stockStatus(p) === 'out_of_stock').length,
  }
}

const bucketKey = (t, bucket) => {
  const d = new Date(t)
  if (bucket === 'hour') return d.getHours()
  if (bucket === 'day') return startOfDay(t)
  if (bucket === 'week') {
    const s = startOfDay(t)
    const dow = (new Date(s).getDay() + 6) % 7 // Monday-based weeks
    return s - dow * DAY
  }
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime()
}

const bucketLabel = (key, bucket) => {
  if (bucket === 'hour') return `${String(key).padStart(2, '0')}:00`
  const d = new Date(key)
  if (bucket === 'month') return d.toLocaleDateString('en-NG', { month: 'short', year: '2-digit' })
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

function emptyBuckets(range, bucket) {
  const keys = []
  if (bucket === 'hour') {
    for (let h = 0; h < 24; h++) keys.push(h)
    return keys
  }
  let t = bucketKey(range.start, bucket)
  while (t <= range.end) {
    keys.push(t)
    if (bucket === 'day') t += DAY
    else if (bucket === 'week') t += 7 * DAY
    else {
      const d = new Date(t)
      t = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
    }
  }
  return keys
}

/**
 * Revenue/orders per bucket for `range`, plus the matching bucket of the
 * previous period (same offset) as a comparison series.
 */
export function salesSeries(orders, range, bucket = bucketFor(range.days)) {
  const keys = emptyBuckets(range, bucket)
  const rows = new Map(keys.map((k, i) => [k, { key: k, index: i, label: bucketLabel(k, bucket), revenue: 0, orders: 0, units: 0, previousRevenue: 0 }]))
  const shift = range.start - range.previous.start
  for (const o of orders) {
    const t = Date.parse(o.createdAt)
    if (t >= range.start && t <= range.end) {
      const row = rows.get(bucketKey(t, bucket))
      if (!row) continue
      row.orders++
      if (isRevenueOrder(o)) {
        row.revenue += o.total
        row.units += o.items.reduce((s, l) => s + l.quantity, 0)
      }
    } else if (t >= range.previous.start && t <= range.previous.end && isRevenueOrder(o)) {
      const row = rows.get(bucketKey(bucket === 'hour' ? t : t + shift, bucket))
      if (row) row.previousRevenue += o.total
    }
  }
  return [...rows.values()]
}

export function revenueByCategory(products, categories, orders, range) {
  const sales = productSales(orders, range)
  const byCat = Object.fromEntries(categories.map((c) => [c.id, { id: c.id, name: c.name, revenue: 0, units: 0 }]))
  for (const p of products) {
    const s = sales[p.id]
    if (s && byCat[p.category]) {
      byCat[p.category].revenue += s.revenue
      byCat[p.category].units += s.units
    }
  }
  return Object.values(byCat).sort((a, b) => b.revenue - a.revenue)
}

export function customerGrowth(customers, range, bucket = bucketFor(range.days)) {
  const keys = emptyBuckets(range, bucket === 'hour' ? 'day' : bucket)
  const b = bucket === 'hour' ? 'day' : bucket
  const before = customers.filter((c) => Date.parse(c.createdAt) < range.start).length
  const counts = new Map(keys.map((k) => [k, 0]))
  for (const c of customers) {
    const t = Date.parse(c.createdAt)
    if (t >= range.start && t <= range.end) {
      const k = bucketKey(t, b)
      if (counts.has(k)) counts.set(k, counts.get(k) + 1)
    }
  }
  let running = before
  return keys.map((k) => {
    running += counts.get(k)
    return { key: k, label: bucketLabel(k, b), newCustomers: counts.get(k), totalCustomers: running }
  })
}

export function orderStatusBreakdown(orders, range) {
  const out = { pending: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 }
  for (const o of orders) if (!range || inRange(o.createdAt, range)) out[o.status]++
  return out
}

export function paymentSummary(payments) {
  const s = { received: 0, success: 0, pending: 0, failed: 0, refunded: 0, cancelled: 0, review: 0, pendingAmount: 0, refundedAmount: 0 }
  for (const p of payments) {
    s[p.status]++
    if (p.status === 'success') s.received += p.amount
    if (p.status === 'pending') s.pendingAmount += p.amount
    if (p.status === 'refunded') s.refundedAmount += p.amount
  }
  return s
}

/** Recent customer-side events for the activity feed. */
export function recentActivity(data, limit = 8) {
  const byId = Object.fromEntries(data.customers.map((c) => [c.id, c]))
  const events = []
  for (const c of data.customers) if (!c.guest) events.push({ id: `reg-${c.id}`, type: 'customer', at: c.createdAt, customer: c, text: 'created an account' })
  for (const o of data.orders.slice(0, 60)) {
    const c = byId[o.customerId]
    events.push({ id: `ord-${o.id}`, type: 'order', at: o.createdAt, customer: c, orderId: o.id, text: `placed order ${o.id} · ${formatNaira(o.total)}` })
    if (o.status === 'delivered') {
      events.push({ id: `del-${o.id}`, type: 'delivered', at: o.updatedAt, customer: c, orderId: o.id, text: `received order ${o.id}` })
    }
  }
  for (const p of data.payments.slice(0, 60)) {
    if (p.status === 'failed') events.push({ id: `pay-${p.reference}`, type: 'payment_failed', at: p.createdAt, customer: byId[p.customerId], orderId: p.orderId, text: `had a failed payment for ${p.orderId}` })
  }
  return events
    .filter((e) => e.customer && Date.parse(e.at) <= Date.now())
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, limit)
}

/** Items for the topbar notification bell. */
export function buildNotifications(data) {
  const items = []
  for (const p of data.products) {
    const s = stockStatus(p)
    if (p.status !== 'active') continue
    if (s === 'out_of_stock') items.push({ id: `oos-${p.id}-${p.updatedAt}`, tone: 'danger', title: `${p.name} is out of stock`, body: 'Customers cannot purchase this product.', to: `/admin/inventory?q=${encodeURIComponent(p.name)}`, at: p.updatedAt })
    else if (s === 'low_stock') items.push({ id: `low-${p.id}-${p.stock}`, tone: 'warning', title: `Low stock: ${p.name}`, body: `Only ${p.stock} left (threshold ${p.lowStockThreshold}).`, to: `/admin/inventory?q=${encodeURIComponent(p.name)}`, at: p.updatedAt })
  }
  for (const o of data.orders) {
    if (o.status === 'pending') items.push({ id: `pend-${o.id}`, tone: 'info', title: `New order ${o.id} awaiting action`, body: `${formatNaira(o.total)} · ${o.items.length} item${o.items.length > 1 ? 's' : ''}`, to: `/admin/orders/${o.id}`, at: o.createdAt })
  }
  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

/** Sort helper used by tables: compares strings, numbers and ISO dates. */
export function compareBy(get, dir = 'asc') {
  const m = dir === 'asc' ? 1 : -1
  return (a, b) => {
    const x = get(a)
    const y = get(b)
    if (x == null) return 1
    if (y == null) return -1
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * m
    return String(x).localeCompare(String(y), 'en', { numeric: true }) * m
  }
}
