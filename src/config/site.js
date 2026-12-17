// Single source of truth for brand details, contact channels and navigation.
// Update values here and they propagate across the whole site.

export const SITE = {
  name: 'Premium Skin Aesthetics',
  shortName: 'Premium Skin',
  tagline: 'Where Skin Confidence Meets Exceptional Care.',
  description:
    'A destination for professional skincare, advanced aesthetic treatments and a carefully curated skincare shop.',
}

export const WHATSAPP_NUMBER = '2347085593686'
export const WHATSAPP_DISPLAY = '+234 708 559 3686'

// PLACEHOLDER — no public email address has been supplied yet.
export const CONTACT_EMAIL = null

export const SOCIAL = {
  instagram: {
    label: 'Instagram',
    handle: '@premiumskin_aesthetics',
    // Matches the account that published the homepage hero reel.
    url: 'https://www.instagram.com/premiumskin_aesthetics/',
  },
  facebook: {
    label: 'Facebook',
    handle: 'Premium Skin Aesthetics',
    url: 'https://www.facebook.com/share/19yuYRJHdf/',
  },
  tiktok: {
    label: 'TikTok',
    handle: '@premiumskin_aesthetics',
    url: 'https://www.tiktok.com/@premiumskin_aesthetics',
  },
  whatsapp: {
    label: 'WhatsApp',
    handle: WHATSAPP_DISPLAY,
    url: `https://wa.me/${WHATSAPP_NUMBER}`,
  },
}

/** Instagram reel featured in the homepage hero (official embed only). */
export const HERO_INSTAGRAM_REEL = 'https://www.instagram.com/reel/DKRntRdinD8/'

// Primary navigation (header).
export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Treatments', to: '/treatments' },
  { label: 'Shop', to: '/shop' },
  { label: 'Contact', to: '/contact' },
]

// Secondary pages — mobile menu + footer.
export const EXPLORE_LINKS = [
  { label: 'Laser', to: '/laser' },
  { label: 'Skin Concerns', to: '/skin-concerns' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Book an Appointment', to: '/book' },
  { label: 'Track an Order', to: '/track-order' },
]

export const LEGAL_LINKS = [
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Terms & Conditions', to: '/terms' },
]

export const CONSULTATION_NOTE =
  'Treatment suitability and final recommendations are determined during a professional consultation. Results vary by individual.'
