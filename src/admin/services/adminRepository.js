// ------------------------------------------------------------------
// Admin data repository — talks to the API server (/api/admin/…), which
// checks the admin role and reads/writes Supabase.
//
// Each function returns the saved record. The provider in
// `state/AdminDataContext.jsx` then reloads the store, so every screen shows
// what is actually in the database. Validation errors are thrown as
// `ValidationError` with a `fields` map so forms can show messages next to
// the right input; the server repeats all validation.
// ------------------------------------------------------------------

import { ApiError, api } from '../../lib/api'
import { getToken } from './authService'

export class ValidationError extends Error {
  constructor(fields, message = 'Please correct the highlighted fields.') {
    super(message)
    this.fields = fields
  }
}

async function call(path, opts = {}) {
  const token = await getToken()
  if (!token) throw new ApiError(401, 'Your session has ended. Please sign in again.')
  try {
    return await api(`/admin${path}`, { ...opts, token })
  } catch (err) {
    if (err.fields) throw new ValidationError(err.fields, err.message)
    throw err
  }
}

const isInt = (n) => Number.isInteger(n)
const seg = encodeURIComponent

/** Everything the dashboard shows: products, orders, customers, settings, … */
export const loadStore = () => call('/store')

// ---------------------------------------------------------------- products

export function validateProduct(input, db) {
  const f = {}
  const name = input.name?.trim() ?? ''
  if (name.length < 2) f.name = 'Enter a product name (at least 2 characters).'
  else if (name.length > 120) f.name = 'Keep the name under 120 characters.'
  if (!db.categories.some((c) => c.id === input.category)) f.category = 'Choose a category.'
  if (!isInt(input.price) || input.price <= 0) f.price = 'Enter a price in whole Naira, greater than 0.'
  if (input.salePrice != null) {
    if (!isInt(input.salePrice) || input.salePrice <= 0) f.salePrice = 'Enter a valid discounted price.'
    else if (isInt(input.price) && input.salePrice >= input.price) f.salePrice = 'The discounted price must be lower than the regular price.'
  }
  if (!isInt(input.stock) || input.stock < 0) f.stock = 'Quantity must be a whole number, 0 or more.'
  if (!isInt(input.lowStockThreshold) || input.lowStockThreshold < 0) f.lowStockThreshold = 'Enter a whole number, 0 or more.'
  const description = input.description?.trim().length ?? 0
  if (description < 10) f.description = 'Add a description (at least 10 characters).'
  else if (description > 3000) f.description = 'Keep the description under 3000 characters.'
  if (Object.keys(f).length) throw new ValidationError(f)
}

export async function createProduct(db, input) {
  validateProduct(input, db)
  const shortDescription = input.shortDescription?.trim() || `${input.description.trim().split('.')[0]}.`.slice(0, 200)
  return (await call('/products', { method: 'POST', body: { ...input, shortDescription } })).product
}

export async function updateProduct(db, id, patch) {
  const current = db.products.find((p) => p.id === id)
  if (!current) throw new Error('This product no longer exists.')
  validateProduct({ ...current, ...patch }, db)
  // Send only what was edited, so a form opened earlier cannot overwrite
  // changes made since — above all stock sold in the meantime.
  const changed = Object.fromEntries(Object.entries(patch).filter(([k, v]) => JSON.stringify(v || null) !== JSON.stringify(current[k] || null)))
  if (!Object.keys(changed).length) return current
  return (await call(`/products/${seg(id)}`, { method: 'PATCH', body: changed })).product
}

export const deleteProduct = (_db, id) => call(`/products/${seg(id)}`, { method: 'DELETE' })

/** mode: 'add' (restock / return) | 'remove' | 'set' */
export async function adjustStock(_db, id, { mode, quantity, reason = 'adjustment', note = null }) {
  if (!isInt(quantity) || quantity < 0 || (mode !== 'set' && quantity === 0)) {
    throw new ValidationError({ quantity: 'Enter a whole number greater than 0.' })
  }
  return (await call(`/products/${seg(id)}/stock`, { method: 'POST', body: { mode, quantity, reason, note } })).product
}

// ---------------------------------------------------------------- categories

export async function saveCategory(db, input, id = null) {
  const name = input.name?.trim() ?? ''
  const f = {}
  if (name.length < 2) f.name = 'Enter a category name.'
  if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== id)) f.name = 'A category with this name already exists.'
  if (Object.keys(f).length) throw new ValidationError(f)
  const body = { name, description: input.description?.trim() ?? '' }
  return (await call(id ? `/categories/${seg(id)}` : '/categories', { method: id ? 'PATCH' : 'POST', body })).category
}

export async function deleteCategory(db, id) {
  const used = db.products.filter((p) => p.category === id).length
  if (used) throw new Error(`Move or delete the ${used} product${used > 1 ? 's' : ''} in this category first.`)
  return call(`/categories/${seg(id)}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------- orders

export const updateOrderStatus = (_db, orderId, status, note = '') => call(`/orders/${seg(orderId)}`, { method: 'PATCH', body: { status, note } })

export async function addOrderNote(_db, orderId, note) {
  if (!note?.trim()) throw new ValidationError({ note: 'Write a note first.' })
  return call(`/orders/${seg(orderId)}/notes`, { method: 'POST', body: { note } })
}

// ---------------------------------------------------------------- bookings

export const updateBookingStatus = (_db, id, status) => call(`/bookings/${seg(id)}`, { method: 'PATCH', body: { status } })

// ---------------------------------------------------------------- announcements

export function validateAnnouncement(input) {
  const f = {}
  if ((input.title?.trim().length ?? 0) < 4) f.title = 'Enter a title (at least 4 characters).'
  else if (input.title.trim().length > 90) f.title = 'Keep the title under 90 characters so it fits the site banner.'
  if ((input.message?.trim().length ?? 0) < 10) f.message = 'Enter a description (at least 10 characters).'
  if (input.startsAt && input.endsAt && input.endsAt < input.startsAt) f.endsAt = 'The end date must be after the start date.'
  if (input.link && !/^(\/|https?:\/\/)/.test(input.link)) f.link = 'Use a site path like /shop or a full https:// link.'
  if (Object.keys(f).length) throw new ValidationError(f)
}

export async function saveAnnouncement(_db, input, id = null) {
  validateAnnouncement(input)
  return (await call(id ? `/announcements/${seg(id)}` : '/announcements', { method: id ? 'PATCH' : 'POST', body: input })).announcement
}

export const deleteAnnouncement = (_db, id) => call(`/announcements/${seg(id)}`, { method: 'DELETE' })

export const setAnnouncementPublished = async (_db, id, published) => (await call(`/announcements/${seg(id)}`, { method: 'PATCH', body: { published } })).announcement

// ---------------------------------------------------------------- undo

/** Puts back a record that was just deleted ("Undo"). */
export async function restore(_db, key, record) {
  return call(`/${key}`, { method: 'POST', body: record }) // key: 'products' | 'announcements'
}

// ---------------------------------------------------------------- settings

export const updateSettings = async (_db, settings) => (await call('/settings', { method: 'PATCH', body: settings })).settings
