import Reveal, { ImageReveal } from '../ui/Reveal'
import Img from '../ui/Img'
import Button from '../ui/Button'
import { IMAGES } from '../../config/images'
import { JOURNEY } from '../../data/content'

/** "Our skincare philosophy" — the clinic's approach and client journey. */
export default function Experience() {
  return (
    <section className="relative overflow-hidden bg-ink text-white" aria-labelledby="experience-title">
      <div className="grid lg:grid-cols-2">
        <ImageReveal className="relative min-h-[24rem] lg:min-h-full">
          <Img {...IMAGES.clinical} sizes="(min-width:1024px) 50vw, 100vw" />
        </ImageReveal>

        <div className="section px-5 md:px-12 xl:px-20">
          <Reveal className="max-w-xl">
            <p className="eyebrow mb-6 text-champagne">Our Skincare Philosophy</p>
            <h2 id="experience-title" className="display-lg">
              Confidence Begins With <em className="italic text-mint">Healthy, Beautiful</em> Skin.
            </h2>
            <p className="mt-8 text-lg leading-relaxed text-white/75">
              No two skins are the same. Understanding your individual skin needs — its type, history and
              sensitivities — is what allows us to choose treatments that are appropriate for you, rather than
              simply popular.
            </p>
          </Reveal>

          <ol className="mt-12 max-w-xl">
            {JOURNEY.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 0.08} className="grid grid-cols-[3rem_1fr] border-t border-white/12 py-6">
                <span className="font-serif text-xl italic text-gold">0{i + 1}</span>
                <div>
                  <h3 className="font-serif text-2xl">{step.title}</h3>
                  <p className="mt-1.5 text-[0.98rem] leading-relaxed text-white/65">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>

          <Reveal delay={0.2} className="mt-10">
            <Button to="/book">Book an Appointment</Button>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
