// Editorial imagery registry. Each image ships in two widths (800 / 1600)
// as optimised WebP in /public/images. To use the clinic's own photography,
// add files following the same `<name>-800.webp` / `<name>-1600.webp`
// convention and update the entries below.
//
// Current images: Unsplash (free licence), used as illustrative
// brand imagery only — never as client results.

const img = (name, alt) => ({
  src: `/images/${name}-1600.webp`,
  srcSet: `/images/${name}-800.webp 800w, /images/${name}-1600.webp 1600w`,
  alt,
})

export const IMAGES = {
  facialMask: img('facial-mask', 'Aesthetician applying a soothing facial mask with a brush'),
  peel: img('peel-treatment', 'Treatment mask being brushed onto a client’s face during a facial'),
  serum: img('serum-drop', 'Hands releasing a drop of serum from an amber glass bottle'),
  portrait: img('portrait', 'Portrait of a woman with clear, natural-looking skin'),
  clinical: img('clinical-procedure', 'Gloved practitioner performing a precise facial skin procedure'),
  spa: img('spa-still', 'Calm treatment room details: folded towel, candle and fresh tulips'),
  massage: img('facial-massage', 'Practitioner performing a gentle facial massage on a relaxed client'),
  ritual: img('ritual-flatlay', 'Natural skincare ritual flat lay with towel, brush and mineral salts'),
}

// Representative image per treatment category (cards + treatment details).
// Illustrative only — swap for the clinic's own photography when available.
export const CATEGORY_IMAGES = {
  featured: IMAGES.spa,
  laser: IMAGES.clinical,
  acne: IMAGES.serum,
  botox: IMAGES.portrait,
  fillers: IMAGES.portrait,
  injectables: IMAGES.clinical,
  mesotherapy: IMAGES.massage,
  facials: IMAGES.facialMask,
  peels: IMAGES.peel,
  depigmenting: IMAGES.ritual,
  'skin-tags': IMAGES.clinical,
  consultation: IMAGES.spa,
}

export const imageForService = (service) =>
  CATEGORY_IMAGES[service.categories.find((c) => c !== 'featured') ?? service.categories[0]] ?? IMAGES.spa
