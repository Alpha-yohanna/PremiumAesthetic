import { ArrowUpRight } from 'lucide-react'
import Reveal from '../ui/Reveal'
import SectionHeading from '../ui/SectionHeading'
import { InstagramIcon, TikTokIcon } from '../ui/BrandIcons'
import { SOCIAL } from '../../config/site'

const CHANNELS = [
  {
    ...SOCIAL.instagram,
    Icon: InstagramIcon,
    blurb: 'Treatment moments, skincare insight and the latest from the clinic.',
    cta: 'Follow on Instagram',
  },
  {
    ...SOCIAL.tiktok,
    Icon: TikTokIcon,
    blurb: 'Behind the scenes, treatment walkthroughs and everyday skin education.',
    cta: 'Follow on TikTok',
  },
]

export default function SocialSection() {
  return (
    <section className="section bg-white" aria-labelledby="social-title">
      <div className="container-luxe">
        <SectionHeading
          align="center"
          eyebrow="@premiumskin_aesthetics"
          title={
            <span id="social-title">
              Follow the <em className="italic text-mint-ink">Premium Skin</em> Experience.
            </span>
          }
        />

        <ul className="mx-auto mt-14 grid max-w-5xl gap-5 md:grid-cols-2">
          {CHANNELS.map(({ label, handle, url, Icon, blurb, cta }, i) => (
            <Reveal as="li" key={label} delay={i * 0.1}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex h-full flex-col overflow-hidden border border-line p-8 transition-colors duration-500 hover:border-ink hover:bg-ink md:p-10"
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-14 place-items-center rounded-full bg-mint text-ink transition-colors duration-500 group-hover:bg-turquoise">
                    <Icon className="size-6" />
                  </span>
                  <ArrowUpRight
                    className="size-5 text-stone transition-all duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-mint"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-10 text-[0.65rem] font-semibold uppercase tracking-[0.26em] text-mint-ink transition-colors duration-500 group-hover:text-mint">
                  {label}
                </p>
                <p className="mt-2 font-serif text-3xl text-ink transition-colors duration-500 group-hover:text-white md:text-4xl">
                  {handle}
                </p>
                <p className="mt-4 text-[0.92rem] leading-relaxed text-stone transition-colors duration-500 group-hover:text-white/65">
                  {blurb}
                </p>
                <span className="mt-8 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-ink transition-colors duration-500 group-hover:text-white">
                  {cta}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
