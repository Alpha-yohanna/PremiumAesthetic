import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Reveal from '../ui/Reveal'
import Img from '../ui/Img'
import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import { FEATURED_TREATMENTS } from '../../data/content'

export default function FeaturedTreatments() {
  return (
    <section className="section bg-mist" aria-labelledby="featured-title">
      <div className="container-luxe">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Signature Treatments"
            title={<span id="featured-title">Treatments, thoughtfully tailored.</span>}
            lead="A curated selection of our most requested treatments, each recommended following a professional consultation."
          />
          <Reveal className="shrink-0">
            <Button to="/treatments" variant="outline">
              View All Treatments
            </Button>
          </Reveal>
        </div>

        <ul className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_TREATMENTS.map((t, i) => (
            <Reveal as="li" key={t.name} delay={(i % 3) * 0.08} className="group">
              <Link to={t.to} className="block" tabIndex={-1} aria-hidden="true">
                <div className="relative aspect-[4/5] overflow-hidden bg-aqua/40">
                  <Img
                    {...t.image}
                    sizes="(min-width:1024px) 30vw, (min-width:640px) 46vw, 100vw"
                    className="transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.05]"
                  />
                  <span className="absolute left-5 top-5 font-serif text-sm italic text-white drop-shadow">0{i + 1}</span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-4 border border-white/0 transition-colors duration-700 group-hover:border-white/60"
                  />
                </div>
              </Link>
              <h3 className="mt-6 font-serif text-[1.9rem] leading-tight text-ink">
                <Link to={t.to} className="transition-colors duration-300 hover:text-mint-ink">
                  {t.name}
                </Link>
              </h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-stone">{t.description}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
                <Link
                  to={t.to}
                  className="inline-flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-ink"
                  aria-label={`Learn more about ${t.name}`}
                >
                  Learn More
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  to="/book"
                  className="border-b border-turquoise pb-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-mint-ink transition-colors hover:text-ink"
                  aria-label={`Book an appointment for ${t.name}`}
                >
                  Book Appointment
                </Link>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
