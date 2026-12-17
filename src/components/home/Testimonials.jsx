import { Quote } from 'lucide-react'
import Reveal from '../ui/Reveal'
import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import { InstagramIcon } from '../ui/BrandIcons'
import { TESTIMONIALS } from '../../data/content'
import { SOCIAL } from '../../config/site'

// Placeholder reviews are visible in development only — never published.
const items = TESTIMONIALS.filter((t) => !t.placeholder || import.meta.env.DEV)

export default function Testimonials() {
  return (
    <section className="section bg-mist" aria-labelledby="testimonials-title">
      <div className="container-luxe">
        <SectionHeading
          align="center"
          eyebrow="Client Stories"
          title={
            <span id="testimonials-title">
              Kind words from our <em className="italic text-mint-ink">clients.</em>
            </span>
          }
        />

        {items.length ? (
          <ul className="mt-14 grid gap-5 md:grid-cols-3">
            {items.map((t, i) => (
              <Reveal as="li" key={i} delay={i * 0.08} className="relative flex flex-col border border-line bg-white p-8 md:p-9">
                {t.placeholder && (
                  <span className="mb-5 self-start rounded-full border border-dashed border-gold px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-gold-ink">
                    Placeholder · hidden in production
                  </span>
                )}
                <Quote className="size-7 text-gold" strokeWidth={1} aria-hidden="true" />
                <blockquote className="mt-5 flex-1 font-serif text-xl italic leading-relaxed text-ink">“{t.quote}”</blockquote>
                <p className="mt-7 border-t border-line pt-5 text-sm">
                  <span className="font-semibold text-ink">{t.name}</span>
                  <span className="text-stone"> · {t.detail}</span>
                </p>
              </Reveal>
            ))}
          </ul>
        ) : (
          <Reveal className="mx-auto mt-10 max-w-xl text-center">
            <p className="text-lg leading-relaxed text-stone">
              Client stories are shared regularly on our Instagram — see real experiences from the Premium Skin community.
            </p>
            <Button href={SOCIAL.instagram.url} variant="outline" className="mt-8">
              <InstagramIcon className="size-4" /> Read on Instagram
            </Button>
          </Reveal>
        )}
      </div>
    </section>
  )
}
