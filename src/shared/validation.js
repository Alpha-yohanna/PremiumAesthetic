// Validation shared by the browser (instant feedback) and the server (authoritative).

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Normalises Nigerian numbers to +234XXXXXXXXXX; returns null when invalid. */
export function normalisePhone(value) {
  const digits = String(value ?? '').replace(/[^\d+]/g, '')
  let local
  if (/^\+234\d{10}$/.test(digits)) local = digits.slice(4)
  else if (/^234\d{10}$/.test(digits)) local = digits.slice(3)
  else if (/^0\d{10}$/.test(digits)) local = digits.slice(1)
  else if (/^\+\d{8,15}$/.test(digits)) return digits // international number
  else return null
  return /^[789]\d{9}$/.test(local) ? `+234${local}` : null
}

const clean = (v) => String(v ?? '').trim()

export function validateCustomer(c = {}) {
  const errors = {}
  if (clean(c.fullName).length < 2) errors.fullName = 'Please enter your full name.'
  if (clean(c.fullName).length > 120) errors.fullName = 'Name is too long.'
  if (!EMAIL_RE.test(clean(c.email))) errors.email = 'Please enter a valid email address.'
  if (!normalisePhone(c.phone)) errors.phone = 'Please enter a valid phone number, e.g. 0803 123 4567.'
  return errors
}

export function validateDelivery(d = {}, states) {
  const errors = {}
  if (!states.includes(d.state)) errors.state = 'Please choose your state.'
  if (clean(d.city).length < 2) errors.city = 'Please enter your city or town.'
  if (clean(d.address).length < 8) errors.address = 'Please enter your full delivery address.'
  if (clean(d.address).length > 400) errors.address = 'Address is too long.'
  if (clean(d.instructions).length > 500) errors.instructions = 'Please keep instructions under 500 characters.'
  return errors
}
