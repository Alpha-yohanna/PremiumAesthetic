import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import Reveal, { ImageReveal } from '../components/ui/Reveal'
import Img from '../components/ui/Img'
import ServiceCard from '../components/ui/ServiceCard'
import SectionHeading from '../components/ui/SectionHeading'
import ConsultationNote from '../components/ui/ConsultationNote'
import Button from '../components/ui/Button'
import Faq from '../components/ui/Faq'
import FinalCta from '../components/home/FinalCta'
import { IMAGES } from '../config/images'
import { servicesIn, CATEGORY_BY_ID } from '../data/services'

const laser = servicesIn('laser')
const hairReduction = laser.filter((s) => s.group === 'Laser Hair Reduction')
const removal = laser.filter((s) => s.group !== 'Laser Hair Reduction')

const FACTS = [
  { value: '6–12', label: 'Sessions typically required' },
  { value: '4–8', label: 'Weeks usually between sessions' },
  { value: '3', label: 'Month packages per area' },
]

const FAQS = [
  {
    q: 'How many laser hair reduction sessions will I need?',
    a: 'Laser hair reduction typically requires 6–12 sessions, usually 4–8 weeks apart. Results vary by individual, and your plan is confirmed during consultation.',
  },
  {
    q: 'What does the Full Body package include?',
    a: 'Full Body includes legs, arms, underarms, back, abdomen and face. It excludes intimate areas, which are available separately as Bikini, Brazilian or Hollywood packages.',
  },
  {
    q: 'Does the price of tattoo removal vary?',
    a: 'Yes. Laser Tattoo Removal is offered as a 3-session package and the price varies according to tattoo size.',
  },
  {
    q: 'Do I need a consultation first?',
    a: 'Yes. A consultation is a prerequisite for all treatments, so we can assess suitability and recommend the right plan for you.',
  },
]

export default function Laser() {
  useSeo({
    title: 'Laser Hair Reduction & Laser Tattoo Removal',
    description:
      'Laser hair reduction packages from face to full body, plus laser tattoo and microblading removal at Premium Skin Aesthetics & Laser Clinic. View NGN prices and book online.',
    image: IMAGES.clinical.src,
  })

  return (
    <>
      <PageHero
        eyebrow="Laser Treatments"
        title={
          <>
            Smooth, <em className="italic text-mint-ink">confident</em> skin with laser.
          </>
        }
        lead="Laser hair reduction packages for every area, together with laser tattoo and microblading removal."
        image={IMAGES.clinical}
      >
        <Button to="/book?treatment=consultation-in-clinic">Book Laser Consultation</Button>
      </PageHero>

      {/* About laser hair reduction */}
      <section className="section bg-white">
        <div className="container-luxe grid items-center gap-14 lg:grid-cols-12 lg:gap-20">
          <ImageReveal className="aspect-[4/5] lg:col-span-5">
            <Img {...IMAGES.spa} sizes="(min-width:1024px) 38vw, 100vw" />
          </ImageReveal>
          <div className="lg:col-span-7">
            <Reveal>
              <p className="eyebrow mb-6 text-mint-ink">Laser Hair Reduction</p>
              <h2 className="display-lg text-ink">Long-term reduction in hair growth.</h2>
              <p className="mt-8 text-lg leading-relaxed text-stone">{CATEGORY_BY_ID.laser.intro}</p>
            </Reveal>
            <Reveal delay={0.1}>
              <dl className="mt-12 grid grid-cols-3 border-t border-line">
                {FACTS.map((f) => (
                  <div key={f.label} className="flex flex-col border-r border-line py-6 pr-4 last:border-r-0 [&:not(:first-child)]:pl-4 md:[&:not(:first-child)]:pl-8">
                    <dt className="order-2 mt-2 text-xs leading-snug text-stone">{f.label}</dt>
                    <dd className="font-serif text-4xl text-ink md:text-5xl">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Hair reduction packages */}
      <section className="section bg-mist" aria-labelledby="lhr-title">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Packages by Area"
            title={<span id="lhr-title">Laser hair reduction packages.</span>}
            lead="Each package runs over 3 months, with 1-hour appointments. Prices in Naira (NGN)."
          />
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {hairReduction.map((s, i) => (
              <Reveal as="li" key={s.id} delay={(i % 4) * 0.05}>
                <ServiceCard service={s} />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Removal */}
      <section className="section bg-white" aria-labelledby="removal-title">
        <div className="container-luxe">
          <SectionHeading
            eyebrow="Laser Removal"
            title={<span id="removal-title">Tattoo &amp; microblading removal.</span>}
          />
          <ul className="mt-14 grid gap-5 md:grid-cols-2">
            {removal.map((s, i) => (
              <Reveal as="li" key={s.id} delay={i * 0.08}>
                <ServiceCard service={s} eyebrow="Laser Removal" />
              </Reveal>
            ))}
          </ul>
          <ConsultationNote className="mt-10" />
        </div>
      </section>

      <section className="section border-t border-line bg-white pt-0">
        <div className="container-luxe grid gap-12 pt-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Good to Know" title="Laser questions." size="display-md" />
          </div>
          <div className="lg:col-span-8">
            <Faq items={FAQS} />
          </div>
        </div>
      </section>

      <FinalCta
        title={
          <>
            Begin your <em className="italic">laser</em> journey.
          </>
        }
        text="Book a consultation to discuss your areas, sessions and the right package for you."
        button="Book Laser Consultation"
      />
    </>
  )
}
