const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
})

/** "₦58,000" — Intl output normalised to the familiar ₦ glyph. */
export function formatNaira(amount) {
  return naira.format(amount).replace(/NGN\s?/, '₦')
}

/** Structured price parts so the UI can style prefix / amount / unit separately. */
export function priceParts(price) {
  if (price.free) return { prefix: null, amount: 'Free', unit: null, text: 'Free' }
  const amount = formatNaira(price.amount)
  const prefix = price.from ? 'From' : null
  const unit = price.unit ?? null
  return { prefix, amount, unit, text: [prefix, amount, unit].filter(Boolean).join(' ') }
}
