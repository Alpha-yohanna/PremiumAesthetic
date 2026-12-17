import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import Reveal, { ImageReveal } from '../components/ui/Reveal'
import Img from '../components/ui/Img'
import Button from '../components/ui/Button'
import SectionHeading from '../components/ui/SectionHeading'
import WhyChoose from '../components/home/WhyChoose'
import FinalCta from '../components/home/FinalCta'
import { JOURNEY } from '../data/content'
import { IMAGES } from '../config/images'

const VALUES = [
  {
    title: 'Understanding first',
    text: 'We take time to understand your skin before recommending anything. That is why a consultation comes before every treatment.',
  },
  {
    title: 'Honest recommendations',
    text: 'We recommend treatments that are appropriate for your skin — and we are clear about sessions, pricing and what to expect.',
  },
  {
    title: 'Care beyond the treatment',
    text: 'Homecare guidance and complimentary follow-up reviews help support your skin between visits.',
  },
]

export default function About() {
  useSeo({
    title: 'About Us',
    description:
      'Premium Skin Aesthetics & Laser Clinic is a destination for professional skincare, advanced aesthetic treatments and personalised beauty experiences.',
    image: IMAGES.portrait.src,
  })

  return (
    <>
      <PageHero
        eyebrow="About Premium Skin"
        title={
          <>
            Skincare, <em className="italic text-mint-ink">personalised.</em>
          </>
        }
        lead="Premium Skin is a destination for professional skincare, advanced aesthetic treatments and personalised beauty experiences — built around one belief: your skin deserves exceptional care."
        image={IMAGES.portrait}
      />

      {/* Story */}
      <section className="section bg-white">
        <div className="container-luxe grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <Reveal>
            <p className="eyebrow mb-6 text-mint-ink">Our Approach</p>
            <h2 className="display-lg text-ink">
              Every skin tells a <em className="italic text-mint-ink">different</em> story.
            </h2>
            <p className="mt-8 text-lg leading-relaxed text-stone">
              We believe great results begin with understanding. Your skin type, history, lifestyle and goals all
              shape what will work for you — so we never take a one-size-fits-all approach.
            </p>
            <p className="mt-5 leading-relaxed text-stone">
              Whether you are seeking a refreshing facial before an event, a structured programme for acne or
              pigmentation, laser hair reduction or an aesthetic treatment, we create an individualised plan and
              guide you through every step of your skincare journey.
            </p>
            <Button to="/treatments" variant="outline" className="mt-10">
              Explore Treatments
            </Button>
          </Reveal>
          <div className="grid grid-cols-2 gap-4">
            <ImageReveal className="aspect-[3/4]">
              <Img {...IMAGES.ritual} sizes="(min-width:1024px) 22vw, 45vw" />
            </ImageReveal>
            <ImageReveal className="mt-16 aspect-[3/4]">
              <Img {...IMAGES.spa} sizes="(min-width:1024px) 22vw, 45vw" />
            </ImageReveal>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section bg-mist">
        <div className="container-luxe">
          <SectionHeading eyebrow="What Guides Us" title="Our commitment to you." />
          <ul className="mt-14 grid gap-px bg-line md:grid-cols-3">
            {VALUES.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 0.08} className="min-w-0 bg-mist p-6 md:p-10">
                <span className="font-serif text-lg italic text-gold">0{i + 1}</span>
                <h3 className="mt-6 font-serif text-[1.65rem] text-ink md:text-3xl">{v.title}</h3>
                <p className="mt-4 leading-relaxed text-stone">{v.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Journey */}
      <section className="section bg-white">
        <div className="container-luxe">
          <SectionHeading align="center" eyebrow="Your Journey" title="How it works." />
          <ol className="mt-16 grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {JOURNEY.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.08} className="relative border-t border-ink pt-8">
                <span className="absolute -top-px left-0 h-px w-12 bg-gold" aria-hidden="true" />
                <span className="text-[0.65rem] font-semibold uppercase tracking-[0.26em] text-mint-ink">Step 0{i + 1}</span>
                <h3 className="mt-4 font-serif text-3xl text-ink">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-stone">{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <WhyChoose />
      <FinalCta />
    </>
  )
}
