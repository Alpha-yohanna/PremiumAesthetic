import { useId } from 'react'

/**
 * Product imagery. Uses the real product photo when `product.image` is set;
 * otherwise renders an art-directed, on-brand SVG packshot (gold double ring
 * from the logo + a vessel silhouette) so the catalogue looks considered
 * while real photography is pending.
 */
export default function ProductVisual({ product, sizes = '(min-width:1024px) 25vw, 50vw', priority = false, className = '' }) {
  if (product.image) {
    return (
      <img
        src={product.image}
        alt={product.name}
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }
  return <Packshot product={product} className={className} />
}

const SHAPES = {
  dropper: {
    label: { x: 158, y: 290, w: 84, h: 92 },
    draw: (f) => (
      <>
        <rect x="150" y="225" width="100" height="205" rx="18" fill={f.body} />
        <rect x="174" y="200" width="52" height="30" rx="4" fill={f.body} />
        <rect x="168" y="168" width="64" height="38" rx="5" fill={f.gold} />
        <rect x="183" y="92" width="34" height="82" rx="17" fill={f.cap} />
      </>
    ),
  },
  pump: {
    label: { x: 152, y: 285, w: 96, h: 100 },
    draw: (f) => (
      <>
        <rect x="140" y="205" width="120" height="225" rx="24" fill={f.body} />
        <rect x="176" y="172" width="48" height="36" rx="5" fill={f.gold} />
        <rect x="194" y="140" width="12" height="36" fill={f.cap} />
        <path d="M168 128h60a8 8 0 0 1 8 8v4h22v10h-30v-4h-60a8 8 0 0 1-8-8v-2a8 8 0 0 1 8-8Z" fill={f.cap} />
      </>
    ),
  },
  jar: {
    label: { x: 140, y: 348, w: 120, h: 62 },
    draw: (f) => (
      <>
        <rect x="116" y="322" width="168" height="108" rx="16" fill={f.body} />
        <rect x="122" y="270" width="156" height="58" rx="9" fill={f.gold} />
        <rect x="122" y="314" width="156" height="6" fill={f.cap} opacity="0.15" />
      </>
    ),
  },
  tube: {
    label: { x: 168, y: 210, w: 64, h: 110 },
    draw: (f) => (
      <>
        <path d="M138 118h124l-6 18-18 244h-76l-18-244Z" fill={f.body} />
        <rect x="134" y="108" width="132" height="14" rx="3" fill={f.body} />
        <rect x="160" y="376" width="80" height="54" rx="8" fill={f.cap} />
      </>
    ),
  },
  bottle: {
    label: { x: 158, y: 270, w: 84, h: 110 },
    draw: (f) => (
      <>
        <rect x="145" y="190" width="110" height="240" rx="18" fill={f.body} />
        <rect x="180" y="160" width="40" height="34" rx="4" fill={f.body} />
        <rect x="174" y="112" width="52" height="54" rx="7" fill={f.gold} />
      </>
    ),
  },
}

function Packshot({ product, className }) {
  const uid = useId().replace(/:/g, '')
  const shape = SHAPES[product.visual?.shape] ?? SHAPES.bottle
  const tint = product.visual?.tint ?? '#d9e5dc'
  const fills = { body: `url(#body-${uid})`, gold: `url(#gold-${uid})`, cap: '#2a2c29' }
  const { x, y, w, h } = shape.label

  return (
    <svg
      viewBox="0 0 400 500"
      role="img"
      aria-label={`${product.name} — illustrative packshot`}
      preserveAspectRatio="xMidYMid slice"
      className={`h-full w-full ${className}`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint} stopOpacity="0.55" />
          <stop offset="1" stopColor={tint} />
        </linearGradient>
        <linearGradient id={`body-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f3efe7" />
          <stop offset="0.35" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e9e3d8" />
        </linearGradient>
        <linearGradient id={`gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8bb89" />
          <stop offset="0.5" stopColor="#bf9a62" />
          <stop offset="1" stopColor="#9c7a45" />
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill={`url(#bg-${uid})`} />
      {/* The logo's double gold ring */}
      <circle cx="200" cy="262" r="152" fill="none" stroke="#bf9a62" strokeOpacity="0.55" strokeWidth="1.2" />
      <circle cx="206" cy="256" r="146" fill="none" stroke="#bf9a62" strokeOpacity="0.35" strokeWidth="1" />
      <ellipse cx="200" cy="432" rx="104" ry="9" fill="#2a2c29" opacity="0.09" />
      {shape.draw(fills)}
      {/* Label */}
      <rect x={x} y={y} width={w} height={h} rx="3" fill="#fcfaf6" stroke="#bf9a62" strokeOpacity="0.5" strokeWidth="0.8" />
      <text
        x={x + w / 2}
        y={y + h / 2 - 3}
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, serif"
        fontStyle="italic"
        fontSize="15"
        fill="#8a6a37"
      >
        Premium
      </text>
      <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="6.5" letterSpacing="2.4" fill="#5f625c">
        SKIN
      </text>
    </svg>
  )
}
