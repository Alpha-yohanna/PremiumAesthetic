import { useState } from 'react'
import { BRAND_ASSETS } from '../../config/brandAssets'
import { SITE } from '../../config/site'

/**
 * Official circular logo (src/assets/brand/logo.png). Sized by height with
 * auto width so the original proportions are always preserved; the badge's
 * own white ground keeps it crisp on ivory and on charcoal.
 *
 * `withWordmark` adds a typographic lock-up beside the badge so the name
 * stays legible at navigation sizes on small phones.
 */
export default function Logo({ tone = 'dark', withWordmark = false, className = 'h-full' }) {
  const [failed, setFailed] = useState(false)
  const src = tone === 'light' ? BRAND_ASSETS.logoLight : BRAND_ASSETS.logo
  const ink = tone === 'light' ? 'text-white' : 'text-ink'

  const wordmark = (
    <span className={`flex flex-col leading-none ${ink}`}>
      <span className="font-serif text-[1.3rem] font-semibold italic tracking-[-0.01em] md:text-[1.45rem]">Premium Skin</span>
      <span className={`mt-1 text-[0.56rem] font-semibold uppercase tracking-[0.38em] ${tone === 'light' ? 'text-champagne' : 'text-gold-ink'}`}>
        Aesthetics
      </span>
    </span>
  )

  if (!src || failed) return <span aria-label={SITE.name}>{wordmark}</span>

  return (
    <span className={`flex items-center gap-3 ${className}`}>
      <img
        src={src}
        alt={withWordmark ? '' : SITE.name}
        onError={() => setFailed(true)}
        decoding="async"
        width="192"
        height="192"
        className="aspect-square h-full w-auto max-w-none rounded-full object-contain shadow-[0_2px_10px_-4px_rgba(42,44,41,0.25)]"
      />
      {withWordmark && (
        <>
          <span className="sr-only">{SITE.name}</span>
          <span aria-hidden="true">{wordmark}</span>
        </>
      )}
    </span>
  )
}
