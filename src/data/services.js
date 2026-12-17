// ------------------------------------------------------------------
// Premium Skin — service catalogue
//
// • Each service is defined ONCE. A service that belongs to several
//   menus (e.g. Routine Acne Facial → Featured, Acne, Facials) lists
//   every category in `categories`, so it is never duplicated.
// • Variations with different prices stay as separate services.
// • Prices are plain numbers in NGN — edit `price.amount` to update.
//
// price shape: { amount: number, from?: true, unit?: string, varies?: true } | { free: true }
// `varies`: the final amount is agreed in clinic, so it is not paid online.
// ------------------------------------------------------------------

export const CATEGORIES = [
  { id: 'featured', label: 'Featured' },
  {
    id: 'laser',
    label: 'Laser',
    intro:
      'Laser hair reduction is a cosmetic procedure that uses concentrated light energy to target hair follicles, offering long-term reduction in hair growth. It typically requires 6–12 sessions, usually 4–8 weeks apart. Results vary by individual.',
  },
  { id: 'acne', label: 'Acne Treatments' },
  {
    id: 'botox',
    label: 'Botox',
    intro:
      'Botox treatments are injectable procedures used for selected cosmetic and medical indications. Treatment areas and dosage are agreed with you during consultation.',
  },
  { id: 'fillers', label: 'Fillers' },
  { id: 'injectables', label: 'Injectables' },
  {
    id: 'mesotherapy',
    label: 'Mesotherapy',
    intro:
      'Mesotherapy is a minimally invasive technique that delivers active ingredients into the skin through micro-injections or microneedling. Protocols are tailored to your skin following a professional assessment.',
  },
  { id: 'facials', label: 'Facials' },
  { id: 'peels', label: 'Chemical Peels' },
  { id: 'depigmenting', label: 'Depigmenting Treatments' },
  { id: 'skin-tags', label: 'Skin Tag Removal' },
  {
    id: 'consultation',
    label: 'Consultation',
    intro: 'A consultation is a prerequisite for all treatments.',
  },
]

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

const HOUR = '1 hour'
const LASER_PACKAGE = '3 months'
const HAIR = 'Laser Hair Reduction'

export const SERVICES = [
  // ---------------------------------------------------------------- Consultation
  {
    id: 'consultation-in-clinic',
    name: 'Consultation in Clinic',
    categories: ['featured', 'consultation'],
    duration: '20 minutes',
    description:
      'A one-to-one assessment of your skin and goals. A consultation is a prerequisite for all treatments.',
    price: { amount: 20500 },
  },
  {
    id: 'review',
    name: 'Review',
    categories: ['consultation'],
    duration: '30 minutes',
    description: 'A follow-up session after treatment.',
    price: { free: true },
  },

  // ---------------------------------------------------------------- Facials
  {
    id: 'hydra-facial',
    name: 'Hydra Facial',
    categories: ['featured', 'facials'],
    duration: HOUR,
    description: 'Suitable for very congested, dull and dehydrated skin.',
    price: { amount: 58000 },
  },
  {
    id: 'routine-acne-facial',
    name: 'Routine Acne Facial',
    categories: ['featured', 'acne', 'facials'],
    duration: HOUR,
    price: { amount: 58000 },
  },
  {
    id: 'hydra-facial-chemical-peel',
    name: 'Hydra Facial Plus Chemical Peel',
    categories: ['facials'],
    duration: HOUR,
    price: { amount: 95000 },
  },
  {
    id: 'dermaplaning-brightening-peel',
    name: 'Dermaplaning Plus Mild Brightening Peel',
    categories: ['facials'],
    duration: HOUR,
    price: { amount: 90000 },
  },
  {
    id: 'red-carpet-glow-facial',
    name: 'Premium Skin Red Carpet Glow Facial',
    categories: ['facials'],
    duration: '90 minutes',
    description:
      'Customised facial with facial devices, jelly mask and a lunch glow peel with no peeling effect. Suitable for last-minute occasions and events.',
    price: { amount: 100000 },
  },

  // ---------------------------------------------------------------- Acne
  {
    id: 'corrective-acne-single-peel',
    name: 'Corrective Acne Treatment and Single Peel',
    categories: ['featured', 'acne'],
    duration: HOUR,
    price: { amount: 80000 },
  },
  {
    id: 'corrective-acne-double-peel',
    name: 'Corrective Acne Treatment and Double Peel',
    categories: ['featured', 'acne'],
    duration: HOUR,
    price: { amount: 97000 },
  },
  {
    id: 'corrective-acne-triple-peel',
    name: 'Corrective Acne Treatment and Triple Peel',
    categories: ['acne'],
    duration: HOUR,
    price: { amount: 110000 },
  },
  {
    id: 'acne-program-light',
    name: 'Acne Correction Program (Light)',
    categories: ['acne'],
    duration: HOUR,
    description:
      'Combination of two acne treatment sessions and essential homecare. Suitable for beginners.',
    price: { amount: 254000 },
  },
  {
    id: 'acne-program-medium',
    name: 'Acne Correction Program (Medium)',
    categories: ['acne'],
    duration: HOUR,
    description: 'Acne treatment session with two treatment products.',
    price: { amount: 157000 },
  },
  {
    id: 'back-acne',
    name: 'Back Acne Treatment',
    categories: ['acne'],
    duration: HOUR,
    price: { amount: 240000 },
  },
  {
    id: 'chest-acne',
    name: 'Chest Acne Treatment',
    categories: ['acne'],
    duration: HOUR,
    price: { amount: 180000 },
  },

  // ---------------------------------------------------------------- Injectables
  {
    id: 'keloid-shot',
    name: 'Keloid Shot',
    categories: ['featured', 'injectables'],
    duration: HOUR,
    note: 'Price is based on a 1ml syringe.',
    price: { amount: 55000, varies: true },
  },
  {
    id: 'inner-thigh-lipolysis',
    name: 'Inner Thigh Lipolysis',
    categories: ['injectables'],
    duration: HOUR,
    price: { amount: 250000 },
  },
  {
    id: 'arm-lipolysis',
    name: 'Arm Lipolysis',
    categories: ['injectables'],
    duration: HOUR,
    price: { amount: 200000 },
  },
  {
    id: '360-lipolysis',
    name: '360 Lipolysis',
    categories: ['injectables'],
    duration: HOUR,
    description: 'Targets the lower tummy, around the back and folds.',
    price: { amount: 350000 },
  },
  {
    id: 'chin-lipolysis',
    name: 'Chin Lipolysis',
    categories: ['injectables'],
    duration: HOUR,
    price: { amount: 150000 },
  },

  // ---------------------------------------------------------------- Laser
  {
    id: 'laser-tattoo-removal',
    name: 'Laser Tattoo Removal',
    categories: ['laser'],
    duration: HOUR,
    package: '3 sessions',
    note: 'Price varies according to tattoo size.',
    price: { amount: 190000, varies: true },
  },
  {
    id: 'laser-microblading-removal',
    name: 'Laser Microblading / Eyebrow Tattoo Removal',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 250000 },
  },
  {
    id: 'lhr-full-face',
    group: HAIR,
    name: 'Full Face',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 350000 },
  },
  {
    id: 'lhr-full-legs',
    group: HAIR,
    name: 'Full Legs',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 330000 },
  },
  {
    id: 'lhr-full-body',
    group: HAIR,
    name: 'Full Body',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    note: 'Includes legs, arms, underarms, back, abdomen and face. Excludes intimate areas.',
    price: { amount: 1050000 },
  },
  {
    id: 'lhr-brazilian',
    group: HAIR,
    name: 'Brazilian',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 350000 },
  },
  {
    id: 'lhr-hollywood',
    group: HAIR,
    name: 'Hollywood',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 480000 },
  },
  {
    id: 'lhr-bikini',
    group: HAIR,
    name: 'Bikini',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 200000 },
  },
  {
    id: 'lhr-underchin',
    group: HAIR,
    name: 'Underchin (Lower Face)',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 200000 },
  },
  {
    id: 'lhr-underarm',
    group: HAIR,
    name: 'Underarm',
    categories: ['laser'],
    duration: HOUR,
    package: LASER_PACKAGE,
    price: { amount: 200000 },
  },

  // ---------------------------------------------------------------- Botox
  {
    id: 'botox-neck-rejuvenation',
    group: 'Botox',
    name: 'Neck Rejuvenation',
    categories: ['botox'],
    duration: HOUR,
    price: { amount: 10000, unit: 'per unit' },
  },
  {
    id: 'botox-frown-lines',
    group: 'Botox',
    name: 'Frown Lines / Wrinkles',
    categories: ['botox'],
    duration: HOUR,
    price: { amount: 10000, from: true },
  },

  // ---------------------------------------------------------------- Fillers
  {
    id: 'profhilo',
    name: 'Profhilo',
    categories: ['fillers'],
    duration: HOUR,
    description: 'Injectable skin revitalisation treatment.',
    price: { amount: 550000 },
  },
  {
    id: 'filler-neck-rejuvenation',
    group: 'Fillers',
    name: 'Neck Rejuvenation',
    categories: ['fillers'],
    duration: HOUR,
    price: { amount: 650000 },
  },
  {
    id: 'sculptra',
    name: 'Sculptra',
    categories: ['fillers'],
    duration: HOUR,
    price: { amount: 500000 },
  },
  {
    id: 'jawline-fillers',
    name: 'Jawline Definition Fillers (3ml)',
    categories: ['fillers'],
    duration: HOUR,
    price: { amount: 750000 },
  },
  {
    id: 'butt-hip-dip-filler',
    name: 'Butt / Hip Dip Filler (50cc)',
    categories: ['fillers'],
    duration: '2 hours',
    description: 'Intended to enhance volume in the butt / hip dip area.',
    price: { amount: 400000, from: true },
  },

  // ---------------------------------------------------------------- Mesotherapy
  {
    id: 'texture-correction-package',
    name: 'Texture Correction Package',
    categories: ['mesotherapy'],
    duration: HOUR,
    description: 'Suitable for rough skin texture and dull complexion.',
    note: 'Save ₦50,000.',
    price: { amount: 460000 },
  },
  {
    id: 'meso-full-face-prp',
    name: 'Mesotherapy Full Face Rejuvenation with PRP',
    categories: ['mesotherapy'],
    duration: HOUR,
    price: { amount: 400000 },
  },
  {
    id: 'microneedling-cocktail-peel',
    name: 'Microneedling and Superficial Cocktail Brightening Peel',
    categories: ['mesotherapy'],
    duration: HOUR,
    description: 'For skin texture and glow.',
    price: { amount: 210000 },
  },
  {
    id: 'microneedling-prp',
    name: 'Microneedling with PRP',
    categories: ['mesotherapy'],
    duration: HOUR,
    description:
      'For skin rejuvenation and glow. Typically 3–6 sessions are recommended, subject to professional assessment.',
    price: { amount: 150000 },
  },

  // ---------------------------------------------------------------- Chemical peels
  {
    id: 'meso-jessner-pro',
    name: 'Meso Jessner Pro',
    categories: ['peels'],
    duration: HOUR,
    description:
      'Peel indicated for signs of ageing, skin retexturisation, superficial wrinkles, expression lines, loss of firmness, dilated pores, dull skin and irregular tone and texture.',
    price: { amount: 80000 },
  },
  {
    id: 'mplus-depigmenting-peel',
    name: 'Mplus Depigmenting Peel',
    categories: ['peels'],
    duration: HOUR,
    description: 'Medium-depth peel.',
    price: { amount: 125000 },
  },
  {
    id: 'inner-thighs-peel',
    name: 'Inner Thighs Peel',
    categories: ['peels'],
    duration: HOUR,
    price: { amount: 480000 },
  },
  {
    id: 'full-legs-peel',
    name: 'Full Legs Peel',
    categories: ['peels'],
    duration: HOUR,
    price: { amount: 550000 },
  },
  {
    id: 'full-arms-peel',
    name: 'Full Arms Peel',
    categories: ['peels'],
    duration: HOUR,
    price: { amount: 500000, unit: 'per session' },
  },
  {
    id: 'feet-peel',
    name: 'Feet Peel',
    categories: ['peels'],
    duration: HOUR,
    note: 'At least three sessions are required for best results.',
    price: { amount: 240000 },
  },

  // ---------------------------------------------------------------- Depigmenting
  {
    id: 'deep-depigmenting-peel-2',
    name: 'Deep Depigmenting Peel 2',
    categories: ['depigmenting'],
    duration: HOUR,
    package: '2 sessions',
    description: 'Suitable for mild/deep hyperpigmentation and acne-prone skin.',
    price: { amount: 450000 },
  },
  {
    id: 'luminous-signature-peel-2',
    name: 'Luminous Signature Peel 2',
    categories: ['depigmenting'],
    duration: HOUR,
    package: 'Package',
    description: 'MP + C2.',
    price: { amount: 299000 },
  },
  {
    id: 'luminous-signature-peel',
    name: 'Luminous Signature Peel',
    categories: ['depigmenting'],
    duration: HOUR,
    package: 'Package',
    description:
      'MP and UNT for brighter, luminous skin. Suitable for dull skin without serious hyperpigmentation.',
    price: { amount: 190000 },
  },
  {
    id: 'cosmelan-protocol',
    name: 'Cosmelan Protocol (Peel and Homecare)',
    categories: ['depigmenting'],
    duration: HOUR,
    description:
      'Suitable for different types of hyperpigmentation, especially deep and longstanding pigmentation, including melasma and pigmentary demarcation.',
    price: { amount: 750000 },
  },

  // ---------------------------------------------------------------- Skin tags
  {
    id: 'skin-tag-face-neckline',
    name: 'Skin Tag Removal (Face and Neckline)',
    categories: ['skin-tags'],
    duration: HOUR,
    price: { amount: 250000 },
  },
  {
    id: 'skin-tag-whole-face',
    name: 'Skin Tag Removal (Whole Face)',
    categories: ['skin-tags'],
    duration: HOUR,
    price: { amount: 150000 },
  },
  {
    id: 'skin-tag-removal',
    name: 'Skin Tag Removal',
    categories: ['skin-tags'],
    duration: HOUR,
    description: 'Price depends on the number of skin tags.',
    price: { amount: 50000, from: true },
  },
]

export const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s]))

/**
 * Amount (NGN) charged when booking online, or null when there is nothing to
 * pay or the final price is only known in clinic ("from", per unit, varies).
 * The server uses this to price bookings.
 */
export function onlinePrice({ price }) {
  if (price.free || price.from || price.varies) return null
  if (price.unit && price.unit !== 'per session') return null
  return price.amount
}

/** Full name used in search and WhatsApp messages, e.g. "Laser Hair Reduction – Full Face". */
export function serviceTitle(service) {
  return service.group ? `${service.group} – ${service.name}` : service.name
}

export function servicesIn(categoryId) {
  return SERVICES.filter((s) => s.categories.includes(categoryId))
}

export function pickServices(ids) {
  return ids.map((id) => SERVICE_BY_ID[id]).filter(Boolean)
}
