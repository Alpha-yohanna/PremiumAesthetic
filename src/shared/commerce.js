// ------------------------------------------------------------------
// Commerce rules shared by the browser (display) and the server
// (authoritative). The server ALWAYS recomputes totals with these
// functions from its own product prices — client totals are display only.
// ------------------------------------------------------------------

export const CURRENCY = 'NGN'
export const MAX_QTY_PER_ITEM = 10

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River',
  'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT – Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano',
  'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
]

// ⚠️ PLACEHOLDER DELIVERY PRICING — no delivery rates have been supplied.
// Set `provisional: false` once real rates are entered. Fees are in NGN.
export const DELIVERY = {
  provisional: true,
  defaultFee: 5000,
  // Per-state overrides, e.g. { Lagos: 3000, 'FCT – Abuja': 4500 }
  stateFees: {},
  // e.g. 100000 → free delivery for subtotals at or above ₦100,000. null = off.
  freeDeliveryThreshold: null,
}

/** Delivery fee for a state, or null when the state is not yet known. */
export function deliveryFee(state, subtotal, config = DELIVERY) {
  if (!state) return null
  if (config.freeDeliveryThreshold != null && subtotal >= config.freeDeliveryThreshold) return 0
  return config.stateFees[state] ?? config.defaultFee
}

/**
 * lines: [{ price, qty }] → { subtotal, delivery, total }
 * `delivery`/`total` are null until a delivery state is chosen.
 */
export function computeTotals(lines, state, config = DELIVERY) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  const delivery = lines.length ? deliveryFee(state, subtotal, config) : 0
  return { subtotal, delivery, total: delivery == null ? null : subtotal + delivery }
}
