import { IMAGES } from '../config/images'

// Homepage "Featured treatments" showcase. `to` points at the most relevant
// filtered view of the catalogue (or dedicated page).
export const FEATURED_TREATMENTS = [
  {
    name: 'Hydra Facial',
    description: 'A refreshing facial suited to very congested, dull and dehydrated skin.',
    image: IMAGES.facialMask,
    to: '/treatments?category=facials',
    bookAs: 'Hydra Facial',
  },
  {
    name: 'Acne Correction',
    description:
      'Corrective acne treatments, peels and structured programmes with essential homecare.',
    image: IMAGES.serum,
    to: '/treatments?category=acne',
    bookAs: 'Acne Correction',
  },
  {
    name: 'Chemical Peels',
    description:
      'Targeted peels for tone, texture and radiance, from face to body, selected for your skin.',
    image: IMAGES.peel,
    to: '/treatments?category=peels',
    bookAs: 'Chemical Peel',
  },
  {
    name: 'Laser Hair Reduction',
    description:
      'Concentrated light energy targeting hair follicles for long-term reduction in hair growth.',
    image: IMAGES.clinical,
    to: '/laser',
    bookAs: 'Laser Hair Reduction',
  },
  {
    name: 'Skin Rejuvenation',
    description: 'Mesotherapy, microneedling and PRP protocols for skin rejuvenation and glow.',
    image: IMAGES.massage,
    to: '/treatments?category=mesotherapy',
    bookAs: 'Skin Rejuvenation',
  },
  {
    name: 'Botox & Fillers',
    description:
      'Injectable treatments planned carefully around your features and agreed in consultation.',
    image: IMAGES.portrait,
    to: '/treatments?category=fillers',
    bookAs: 'Botox and Fillers',
  },
]

// The client journey (homepage experience section + About page).
export const JOURNEY = [
  {
    title: 'Consultation',
    text: 'A 20-minute assessment of your skin, concerns and goals — the first step for every treatment.',
  },
  {
    title: 'Your Treatment Plan',
    text: 'Clear recommendations, sessions and pricing, tailored to your skin and lifestyle.',
  },
  {
    title: 'Treatment',
    text: 'Delivered with care in a calm, considered environment.',
  },
  {
    title: 'Review',
    text: 'A complimentary follow-up session after treatment to review your progress.',
  },
]

// Homepage pricing highlights (service ids from the catalogue).
export const POPULAR_SERVICE_IDS = [
  'consultation-in-clinic',
  'hydra-facial',
  'red-carpet-glow-facial',
  'corrective-acne-double-peel',
  'lhr-underarm',
  'microneedling-prp',
]

// Skin concerns → related catalogue services. Mappings rely only on the
// clinic's own service descriptions.
export const SKIN_CONCERNS = [
  {
    id: 'acne',
    title: 'Acne',
    summary:
      'Breakouts on the face, back or chest. Corrective treatments, peels and structured programmes with homecare.',
    serviceIds: [
      'routine-acne-facial',
      'corrective-acne-single-peel',
      'corrective-acne-double-peel',
      'corrective-acne-triple-peel',
      'acne-program-light',
      'acne-program-medium',
      'back-acne',
      'chest-acne',
    ],
  },
  {
    id: 'hyperpigmentation',
    title: 'Hyperpigmentation',
    summary:
      'Dark spots, uneven patches and longstanding pigmentation, including melasma and pigmentary demarcation.',
    serviceIds: [
      'deep-depigmenting-peel-2',
      'cosmelan-protocol',
      'mplus-depigmenting-peel',
      'luminous-signature-peel-2',
    ],
  },
  {
    id: 'dull-skin',
    title: 'Dull Skin',
    summary: 'Skin that looks tired or lacks radiance, often before an event or occasion.',
    serviceIds: [
      'hydra-facial',
      'luminous-signature-peel',
      'red-carpet-glow-facial',
      'dermaplaning-brightening-peel',
      'texture-correction-package',
    ],
  },
  {
    id: 'dehydrated-skin',
    title: 'Dehydrated Skin',
    summary: 'Skin that feels tight, congested or lacking moisture.',
    serviceIds: ['hydra-facial', 'hydra-facial-chemical-peel', 'profhilo'],
  },
  {
    id: 'uneven-texture',
    title: 'Uneven Skin Texture',
    summary: 'Rough texture, dilated pores and irregular tone.',
    serviceIds: [
      'texture-correction-package',
      'microneedling-cocktail-peel',
      'meso-jessner-pro',
      'microneedling-prp',
    ],
  },
  {
    id: 'signs-of-ageing',
    title: 'Signs of Ageing',
    summary: 'Superficial wrinkles, expression lines and loss of firmness.',
    serviceIds: [
      'meso-jessner-pro',
      'botox-frown-lines',
      'botox-neck-rejuvenation',
      'filler-neck-rejuvenation',
      'meso-full-face-prp',
    ],
  },
  {
    id: 'unwanted-hair',
    title: 'Unwanted Hair',
    summary: 'Long-term reduction in hair growth with laser, from small areas to full body.',
    serviceIds: [
      'lhr-underarm',
      'lhr-underchin',
      'lhr-full-face',
      'lhr-bikini',
      'lhr-brazilian',
      'lhr-hollywood',
      'lhr-full-legs',
      'lhr-full-body',
    ],
  },
]

export const GALLERY = [
  { ...IMAGES.massage, caption: 'The art of touch', tag: 'Treatment' },
  { ...IMAGES.portrait, caption: 'Natural confidence', tag: 'Beauty' },
  { ...IMAGES.spa, caption: 'Moments of calm', tag: 'Environment' },
  { ...IMAGES.clinical, caption: 'Precision & care', tag: 'Procedure' },
  { ...IMAGES.serum, caption: 'Considered skincare', tag: 'Skincare' },
  { ...IMAGES.facialMask, caption: 'Facial rituals', tag: 'Treatment' },
  { ...IMAGES.ritual, caption: 'Everyday rituals', tag: 'Skincare' },
  { ...IMAGES.peel, caption: 'Tailored peels', tag: 'Treatment' },
]

// ------------------------------------------------------------------
// Client testimonials.
// ⚠️ No genuine reviews have been supplied. The entries below are
// PLACEHOLDERS for layout only: they are labelled in development and are
// automatically HIDDEN in production builds (see Testimonials.jsx).
// Replace with real, consented client reviews and set placeholder: false.
// ------------------------------------------------------------------
export const TESTIMONIALS = [
  {
    quote: 'Placeholder testimonial — replace with a genuine client review about their consultation and treatment experience.',
    name: 'Client name',
    detail: 'Treatment received',
    placeholder: true,
  },
  {
    quote: 'Placeholder testimonial — replace with a genuine client review about the care and professionalism of the team.',
    name: 'Client name',
    detail: 'Treatment received',
    placeholder: true,
  },
  {
    quote: 'Placeholder testimonial — replace with a genuine client review about a skincare product from the shop.',
    name: 'Client name',
    detail: 'Product purchased',
    placeholder: true,
  },
]
