import { db } from './db/index.js'
import { HttpError } from './http.js'

// Managed via /admin.
export const products = db.products

/** What the customer actually pays. */
export const effectivePrice = (p) => (p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price)

/** Customer-safe view: `price` is always the price charged at checkout. */
export const publicProduct = (p) => {
  const { active: _active, status: _status, lowStockThreshold: _threshold, salePrice: _sale, updatedAt: _updated, ...rest } = p
  const price = effectivePrice(p)
  return { ...rest, price, regularPrice: price < p.price ? p.price : null }
}

export async function listPublicProducts() {
  return (await products.list()).filter((p) => p.active).map(publicProduct)
}

/** Same shape as PRODUCT_CATEGORIES in src/shared/products.js. */
export async function listPublicCategories() {
  return (await db.categories.list()).map((c) => ({ id: c.id, label: c.name }))
}

const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)

const str = (v, max, field, required = false) => {
  if (v == null || v === '') {
    if (required) throw new HttpError(422, `${field} is required.`)
    return null
  }
  const s = String(v).trim()
  if (s.length > max) throw new HttpError(422, `${field} is too long.`)
  return s
}
const int = (v, field, min = 0) => {
  const n = Number(v)
  if (!Number.isInteger(n) || n < min) throw new HttpError(422, `${field} must be a whole number ≥ ${min}.`)
  return n
}

const STATUSES = ['active', 'draft', 'archived']
const SHAPES = ['dropper', 'pump', 'jar', 'tube', 'bottle']

/** Validates admin input. Pass the `current` product when editing (PATCH). */
export async function sanitiseProductInput(body, current = null) {
  const partial = Boolean(current)
  const out = {}
  const has = (k) => k in body
  if (!partial || has('name')) out.name = str(body.name, 120, 'Name', true)
  if (!partial || has('category')) {
    if (!(await db.categories.list()).some((c) => c.id === body.category)) throw new HttpError(422, 'Unknown category.', { fields: { category: 'Choose a category.' } })
    out.category = body.category
  }
  if (!partial || has('price')) out.price = int(body.price, 'Price', 1)
  if (!partial || has('stock')) out.stock = int(body.stock, 'Stock')
  if (has('salePrice')) out.salePrice = body.salePrice == null || body.salePrice === '' ? null : int(body.salePrice, 'Discounted price', 1)
  const price = out.price ?? current?.price
  const salePrice = out.salePrice !== undefined ? out.salePrice : current?.salePrice
  if (salePrice != null && salePrice >= price) {
    throw new HttpError(422, 'The discounted price must be lower than the regular price.', { fields: { salePrice: 'The discounted price must be lower than the regular price.' } })
  }
  if (has('lowStockThreshold')) out.lowStockThreshold = int(body.lowStockThreshold, 'Low-stock threshold')
  if (has('status')) {
    if (!STATUSES.includes(body.status)) throw new HttpError(422, 'Unknown product status.')
    out.status = body.status
  } else if (has('active')) out.status = body.active ? 'active' : 'draft'
  if (has('visual')) {
    const { shape, tint } = body.visual ?? {}
    if (!SHAPES.includes(shape) || !/^#[0-9a-f]{6}$/i.test(tint)) throw new HttpError(422, 'Invalid illustration.')
    out.visual = { shape, tint }
  }
  for (const [k, max] of [['shortDescription', 200], ['description', 3000], ['size', 40], ['howToUse', 2000], ['ingredients', 3000]]) {
    if (has(k)) out[k] = str(body[k], max, k)
  }
  if (has('image')) {
    const img = str(body.image, 500, 'Image')
    if (img && !/^(https:\/\/|\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(img)) throw new HttpError(422, 'Image must be an https:// URL or a /path on this site.')
    out.image = img
  }
  for (const k of ['bestseller', 'placeholder']) if (has(k)) out[k] = Boolean(body[k])
  if (has('featured')) out.bestseller = Boolean(body.featured) // the dashboard's name for it
  return out
}

async function uniqueProductId(name) {
  const base = slug(name) || 'product'
  let id = base
  for (let i = 2; await products.get(id); i++) id = `${base}-${i}`
  return id
}

export async function createProduct(body) {
  const input = await sanitiseProductInput(body)
  // `id` + `sku` are sent only by the dashboard's "Undo" after a delete.
  const restoring = typeof body.id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(body.id) && body.id.length <= 90
  return products.create({
    placeholder: false,
    status: 'active',
    bestseller: false,
    image: null,
    description: '',
    shortDescription: '',
    visual: { shape: 'bottle', tint: '#d9e5dc' },
    ...input,
    id: restoring ? body.id : await uniqueProductId(input.name),
    ...(restoring && /^PSA-\d+$/.test(body.sku ?? '') ? { sku: body.sku } : {}),
  })
}

export async function updateProduct(id, body) {
  const current = await products.get(id)
  if (!current) throw new HttpError(404, 'Product not found.')
  const input = await sanitiseProductInput(body, current)
  // Skip an unchanged quantity so saving a form never writes over a sale.
  if (input.stock === current.stock) delete input.stock
  return products.update(id, input)
}
