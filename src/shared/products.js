// ------------------------------------------------------------------
// Premium Skin — skincare shop catalogue (seed data)
//
// ⚠️  PLACEHOLDER CATALOGUE
// No product list, product photography or product prices have been
// supplied yet. Every product below is a clearly labelled SAMPLE so the
// shop, cart and checkout can be designed and tested end-to-end.
//   • `placeholder: true` shows a "Sample product" badge in the UI.
//   • The server REFUSES to take live payments for placeholder products
//     (see server/lib/orders.js), so they can never be sold by accident.
//   • Replace these entries (or manage them in /admin once the server is
//     running) with the real products, descriptions and NGN prices.
//
// This file is pure data — it is shared by the browser and the server.
// price: integer amount in Naira (NGN). stock: units available.
// ------------------------------------------------------------------

export const PRODUCT_CATEGORIES = [
  { id: 'cleansers', label: 'Cleansers' },
  { id: 'serums', label: 'Serums' },
  { id: 'moisturisers', label: 'Moisturisers' },
  { id: 'sun-protection', label: 'Sun Protection' },
  { id: 'treatments', label: 'Targeted Care' },
  { id: 'body', label: 'Body Care' },
]

const SAMPLE_COPY =
  'Placeholder description — replace with the official product description, key ingredients and directions supplied by Premium Skin Aesthetics.'

const p = (data) => ({
  placeholder: true,
  image: null,
  description: SAMPLE_COPY,
  howToUse: null,
  ingredients: null,
  bestseller: false,
  active: true,
  ...data,
})

export const SEED_PRODUCTS = [
  p({
    id: 'gentle-hydrating-cleanser',
    name: 'Gentle Hydrating Cleanser',
    category: 'cleansers',
    size: '150 ml',
    shortDescription: 'A gentle, everyday face cleanser.',
    price: 18000,
    stock: 24,
    bestseller: true,
    visual: { shape: 'pump', tint: '#d9e5dc' },
  }),
  p({
    id: 'clarifying-foaming-wash',
    name: 'Clarifying Foaming Wash',
    category: 'cleansers',
    size: '200 ml',
    shortDescription: 'A foaming wash for oily and combination skin.',
    price: 21500,
    stock: 18,
    visual: { shape: 'tube', tint: '#e9f0ea' },
  }),
  p({
    id: 'brightening-vitamin-c-serum',
    name: 'Brightening Vitamin C Serum',
    category: 'serums',
    size: '30 ml',
    shortDescription: 'A lightweight daily serum for a radiant-looking complexion.',
    price: 38000,
    stock: 12,
    bestseller: true,
    visual: { shape: 'dropper', tint: '#efe3cc' },
  }),
  p({
    id: 'hyaluronic-hydration-serum',
    name: 'Hyaluronic Hydration Serum',
    category: 'serums',
    size: '30 ml',
    shortDescription: 'A water-light serum that layers easily under moisturiser.',
    price: 32000,
    stock: 15,
    visual: { shape: 'dropper', tint: '#d9e5dc' },
  }),
  p({
    id: 'niacinamide-balancing-serum',
    name: 'Niacinamide Balancing Serum',
    category: 'serums',
    size: '30 ml',
    shortDescription: 'A balancing serum for everyday use.',
    price: 29500,
    stock: 0,
    visual: { shape: 'dropper', tint: '#e9f0ea' },
  }),
  p({
    id: 'barrier-repair-moisturiser',
    name: 'Barrier Repair Moisturiser',
    category: 'moisturisers',
    size: '50 ml',
    shortDescription: 'A comforting cream for daily moisture.',
    price: 34000,
    stock: 20,
    bestseller: true,
    visual: { shape: 'jar', tint: '#efe3cc' },
  }),
  p({
    id: 'oil-free-gel-moisturiser',
    name: 'Oil-Free Gel Moisturiser',
    category: 'moisturisers',
    size: '50 ml',
    shortDescription: 'A fresh gel texture for oily and combination skin.',
    price: 27000,
    stock: 9,
    visual: { shape: 'jar', tint: '#d9e5dc' },
  }),
  p({
    id: 'invisible-daily-sunscreen-spf50',
    name: 'Invisible Daily Sunscreen SPF 50',
    category: 'sun-protection',
    size: '50 ml',
    shortDescription: 'A sheer, everyday sunscreen.',
    price: 25000,
    stock: 30,
    bestseller: true,
    visual: { shape: 'tube', tint: '#efe3cc' },
  }),
  p({
    id: 'tinted-mineral-sunscreen',
    name: 'Tinted Mineral Sunscreen',
    category: 'sun-protection',
    size: '40 ml',
    shortDescription: 'A tinted mineral sunscreen for daily wear.',
    price: 28000,
    stock: 6,
    visual: { shape: 'pump', tint: '#e6d3b8' },
  }),
  p({
    id: 'gentle-exfoliating-toner',
    name: 'Gentle Exfoliating Toner',
    category: 'treatments',
    size: '120 ml',
    shortDescription: 'A leave-on toner for smoother-feeling skin.',
    price: 24000,
    stock: 14,
    visual: { shape: 'bottle', tint: '#e9f0ea' },
  }),
  p({
    id: 'overnight-renewal-mask',
    name: 'Overnight Renewal Mask',
    category: 'treatments',
    size: '75 ml',
    shortDescription: 'A once-weekly overnight treatment mask.',
    price: 36000,
    stock: 8,
    visual: { shape: 'jar', tint: '#d9e5dc' },
  }),
  p({
    id: 'smoothing-body-lotion',
    name: 'Smoothing Body Lotion',
    category: 'body',
    size: '250 ml',
    shortDescription: 'A daily body lotion with a silky finish.',
    price: 22000,
    stock: 16,
    visual: { shape: 'pump', tint: '#efe3cc' },
  }),
]

export const PRODUCT_CATEGORY_BY_ID = Object.fromEntries(PRODUCT_CATEGORIES.map((c) => [c.id, c]))
