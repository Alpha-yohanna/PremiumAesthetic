import Reveal, { ImageReveal } from '../ui/Reveal'
import Img from '../ui/Img'
import Button from '../ui/Button'
import { IMAGES } from '../../config/images'

const PILLARS = [
  'Personalised treatment plans',
  'Professional consultation',
  'Modern aesthetic treatments',
  'Skin confidence',
  'Individualised skincare journeys',
]

export default function BrandIntro() {
  return (
    <section id="intro" className="section scroll-mt-20 bg-white">
      <div className="container-luxe grid items-center gap-16 lg:grid-cols-12 lg:gap-20">
        {/* Image composition */}
        <div className="relative lg:col-span-6">
          <ImageReveal className="aspect-[4/5] w-[86%]">
            <Img {...IMAGES.ritual} sizes="(min-width:1024px) 42vw, 86vw" />
          </ImageReveal>
          <Reveal
            delay={0.25}
            className="absolute -bottom-10 right-0 aspect-square w-[44%] border-[10px] border-white bg-white shadow-[0_30px_60px_-40px_rgba(23,27,25,0.5)] md:-bottom-14"
          >
            <Img {...IMAGES.serum} sizes="(min-width:1024px) 20vw, 44vw" />
          </Reveal>
          <span aria-hidden="true" className="absolute -left-3 -top-3 h-24 w-24 border-l border-t border-gold md:-left-5 md:-top-5" />
        </div>

        {/* Copy */}
        <div className="pt-8 lg:col-span-6 lg:pt-0">
          <Reveal>
            <p className="eyebrow mb-6 text-mint-ink">Welcome to Premium Skin</p>
            <h2 className="display-lg text-ink">
              Your Skin Deserves <em className="italic text-mint-ink">Exceptional</em> Care.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-8 text-lg leading-relaxed text-stone">
              Premium Skin is a destination for professional skincare, advanced aesthetic treatments and
              personalised beauty experiences. Every journey begins with understanding you — your skin, your
              goals and how you want to feel.
            </p>
            <p className="mt-5 leading-relaxed text-stone">
              From a refreshing facial to a structured corrective programme, we recommend only what is right for
              your skin, and guide you with care at every step.
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <ul className="mt-10 border-t border-line">
              {PILLARS.map((p, i) => (
                <li key={p} className="flex items-baseline gap-5 border-b border-line py-4">
                  <span className="font-serif text-sm italic text-gold">0{i + 1}</span>
                  <span className="text-[0.95rem] text-ink">{p}</span>
                </li>
              ))}
            </ul>
            <Button to="/about" variant="text" className="mt-10">
              Discover Our Approach
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
