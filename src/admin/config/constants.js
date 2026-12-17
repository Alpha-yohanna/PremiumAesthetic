// ------------------------------------------------------------------
// Admin dashboard — shared enums & configuration.
//
// These values mirror the shape the backend (e.g. Supabase enums /
// check constraints) is expected to use, so UI and DB stay in sync.
// ------------------------------------------------------------------

export const STORE_CURRENCY = 'NGN'

/** Default category list. Editable from Admin → Categories. */
export const DEFAULT_CATEGORIES = [
  { id: 'skincare', name: 'Skincare', description: 'Daily skincare essentials and routines.' },
  { id: 'facial-treatments', name: 'Facial Treatments', description: 'Masks, peels and professional-grade treatments.' },
  { id: 'cleansers', name: 'Cleansers', description: 'Face washes, cleansing balms and micellar waters.' },
  { id: 'serums', name: 'Serums', description: 'Targeted concentrates for specific skin concerns.' },
  { id: 'moisturisers', name: 'Moisturisers', description: 'Creams, gels and lotions for lasting hydration.' },
  { id: 'sunscreen', name: 'Sunscreen', description: 'Broad-spectrum daily sun protection.' },
  { id: 'body-care', name: 'Body Care', description: 'Lotions, scrubs and body treatments.' },
  { id: 'beauty-essentials', name: 'Beauty Essentials', description: 'Tools, accessories and finishing touches.' },
]

export const PRODUCT_STATUSES = {
  active: { label: 'Active', tone: 'success' },
  draft: { label: 'Draft', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'muted' },
}

export const STOCK_STATUSES = {
  in_stock: { label: 'In Stock', tone: 'success' },
  low_stock: { label: 'Low Stock', tone: 'warning' },
  out_of_stock: { label: 'Out of Stock', tone: 'danger' },
}

export const DEFAULT_LOW_STOCK_THRESHOLD = 10

/** Fulfilment lifecycle. `next` lists the statuses an admin may move to. */
export const ORDER_STATUSES = {
  pending: { label: 'Pending', tone: 'warning', next: ['processing', 'cancelled'] },
  processing: { label: 'Processing', tone: 'info', next: ['shipped', 'cancelled'] },
  shipped: { label: 'Shipped', tone: 'accent', next: ['delivered'] },
  delivered: { label: 'Delivered', tone: 'success', next: [] },
  cancelled: { label: 'Cancelled', tone: 'danger', next: [] },
}

export const PAYMENT_STATUSES = {
  success: { label: 'Successful', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  failed: { label: 'Failed', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'muted' },
  cancelled: { label: 'Not completed', tone: 'muted' },
  review: { label: 'Needs review', tone: 'danger' },
}

/** Treatment bookings. Mirrors the check constraints on public.bookings. */
export const BOOKING_STATUSES = {
  requested: { label: 'Requested', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  completed: { label: 'Completed', tone: 'info' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  no_show: { label: 'No show', tone: 'muted' },
}

export const BOOKING_PAYMENT_STATUSES = {
  not_required: { label: 'Not online', tone: 'neutral' },
  pending: { label: 'Pending', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  cancelled: { label: 'Not completed', tone: 'muted' },
  review: { label: 'Needs review', tone: 'danger' },
}
export const UNPAID_BOOKING = ['pending', 'failed', 'cancelled']

export const PAYMENT_METHODS = ['Card', 'Bank Transfer', 'USSD']

/** Payment gateways the server supports (server/lib/payments.js). */
export const PAYMENT_PROVIDERS = {
  paystack: { label: 'Paystack' },
  flutterwave: { label: 'Flutterwave' },
}

export const ANNOUNCEMENT_TYPES = {
  new_arrival: { label: 'New Arrival' },
  discount: { label: 'Special Discount' },
  campaign: { label: 'Promotion' },
  update: { label: 'Store Update' },
}

export const STOCK_MOVEMENT_TYPES = {
  restock: { label: 'Restock', sign: 1 },
  sale: { label: 'Sale', sign: -1 },
  adjustment: { label: 'Adjustment', sign: 0 },
  return: { label: 'Return', sign: 1 },
}

/** Chart palette — brand-derived, validated for colour-vision deficiency. */
export const CHART_COLORS = {
  primary: '#b07d22', // gold
  secondary: '#00876b', // eucalyptus
  tertiary: '#5b5fc7', // indigo
  quaternary: '#c2456f', // rose
  reference: '#a8a29a', // neutral comparison line
  grid: '#eee8dd',
  axis: '#8a857c',
}
export const CHART_SERIES = [CHART_COLORS.primary, CHART_COLORS.secondary, CHART_COLORS.tertiary, CHART_COLORS.quaternary]
