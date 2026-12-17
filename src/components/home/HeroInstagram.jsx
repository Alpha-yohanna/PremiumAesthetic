import { m } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Button from '../ui/Button'
import InstagramEmbed from './InstagramEmbed'
import { InstagramIcon } from '../ui/BrandIcons'
import { HERO_INSTAGRAM_REEL, SOCIAL } from '../../config/site'

const EASE = [0.22, 1, 0.36, 1]

/** Eucalyptus sprig echoing the logo — purely decorative. */
function Sprig({ className = '' }) {
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true" className={className}>
      <path d="M60 158C58 110 64 60 92 6" fill="none" stroke="#8a9f8f" strokeWidth="1.2" />
      {[
        [70, 120, -35],
        [52, 104, 30],
        [76, 84, -40],
        [56, 66, 25],
        [84, 46, -45],
        [68, 30, 20],
      ].map(([cx, cy, r], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx="13" ry="9" transform={`rotate(${r} ${cx} ${cy})`} fill={i % 2 ? '#9fc8b6' : '#7fb39e'} opacity="0.85" />
      ))}
    </svg>
  )
}

export default function HeroInstagram() {
  return (
    <section aria-label="Introduction" className="relative isolate overflow-hidden bg-cream pb-16 pt-24 md:pb-24 md:pt-32 lg:pt-36">
      {/* Soft art direction: sage wash + the logo's gold rings */}
      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[46%] bg-mist lg:block" />
      <span aria-hidden="true" className="gold-rings -bottom-56 -left-56 -z-10 size-[34rem] opacity-60" />

      <div className="container-luxe grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Copy */}
        <div className="lg:col-span-6 xl:col-span-6">
          <m.p
            className="eyebrow text-mint-ink"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
          >
            Premium Skin Aesthetics
          </m.p>
          <m.h1
            className="mt-6 text-[clamp(2.6rem,5.6vw,4.4rem)] leading-[1.1] text-ink"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.2 }}
          >
            Where skin <br className="hidden sm:block" />
            confidence meets <br className="hidden sm:block" />
            <span className="text-mint-ink">exceptional</span> care.
          </m.h1>
          <m.p
            className="mt-7 max-w-lg text-[1.0625rem] leading-relaxed text-stone md:text-lg"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.35 }}
          >
            Personalised skincare treatments and a carefully curated skincare shop — designed to help you look
            refreshed, feel confident and embrace your natural beauty.
          </m.p>
          <m.div
            className="mt-9 flex flex-col gap-3 sm:flex-row"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.45 }}
          >
            <Button to="/treatments" variant="dark">
              Explore Our Treatments
            </Button>
            <Button to="/shop" variant="outline">
              Shop Skincare <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </m.div>
          <m.a
            href={SOCIAL.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex items-center gap-3 text-sm text-stone transition-colors hover:text-ink"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.7 }}
          >
            <InstagramIcon className="size-4 text-mint-ink" />
            Follow {SOCIAL.instagram.handle}
            <span className="sr-only">(opens in a new tab)</span>
          </m.a>
        </div>

        {/* Instagram reel */}
        <m.div
          className="relative mx-auto w-full max-w-[25rem] lg:col-span-6 lg:max-w-[27rem] xl:max-w-[28rem]"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.25 }}
        >
          <span aria-hidden="true" className="gold-rings -inset-8 md:-inset-12" />
          <Sprig className="absolute -left-12 top-6 w-24 -rotate-[28deg] md:-left-16 md:w-28" />
          <Sprig className="absolute -right-10 bottom-10 w-20 rotate-[150deg] md:-right-14 md:w-24" />
          <div className="relative z-10 overflow-hidden rounded-[1.25rem] border border-line bg-white p-2 shadow-[0_40px_80px_-40px_rgba(42,44,41,0.45)]">
            <InstagramEmbed url={HERO_INSTAGRAM_REEL} className="overflow-hidden rounded-[0.9rem]" />
          </div>
        </m.div>
      </div>
    </section>
  )
}
