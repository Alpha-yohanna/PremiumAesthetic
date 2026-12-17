// Official brand assets live in `src/assets/brand/`.
//
//   logo.(svg|png|webp)          – primary logo (used on light backgrounds)
//   logo-light.(svg|png|webp)    – optional light/white logo for dark backgrounds
//   hero.(mp4|webm)              – homepage hero video
//   hero-mobile.(mp4|webm)       – optional portrait/compressed cut for phones
//   hero-poster.(jpg|webp|png)   – optional still frame shown before playback
//
// Files are discovered at build time, so dropping them into the folder is
// all that is needed. Until they exist the site falls back gracefully
// (typographic wordmark + editorial poster image) without broken requests.

const files = import.meta.glob('../assets/brand/*.{svg,png,webp,jpg,jpeg,mp4,webm}', {
  eager: true,
  query: '?url',
  import: 'default',
})

function find(base, exts) {
  for (const ext of exts) {
    const hit = files[`../assets/brand/${base}.${ext}`]
    if (hit) return hit
  }
  return null
}

const IMAGE_EXTS = ['svg', 'png', 'webp', 'jpg', 'jpeg']
const VIDEO_EXTS = ['webm', 'mp4']

const logo = find('logo', IMAGE_EXTS)

export const BRAND_ASSETS = {
  logo,
  logoLight: find('logo-light', IMAGE_EXTS) ?? logo,
  hasDedicatedLightLogo: Boolean(find('logo-light', IMAGE_EXTS)),
  heroVideo: find('hero', VIDEO_EXTS),
  heroVideoMobile: find('hero-mobile', VIDEO_EXTS),
  heroPoster: find('hero-poster', IMAGE_EXTS),
}

export const videoType = (url) => (url?.endsWith('.webm') ? 'video/webm' : 'video/mp4')
