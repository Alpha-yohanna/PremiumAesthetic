import { useState } from 'react'
import { m } from 'framer-motion'
import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import ServiceCard from '../components/ui/ServiceCard'
import ConsultationNote from '../components/ui/ConsultationNote'
import WhatsAppButton from '../components/ui/WhatsAppButton'
import FinalCta from '../components/home/FinalCta'
import { IMAGES } from '../config/images'
import { SKIN_CONCERNS } from '../data/content'
import { pickServices } from '../data/services'

export default function SkinConcerns() {
  const [activeId, setActiveId] = useState(SKIN_CONCERNS[0].id)
  const active = SKIN_CONCERNS.find((c) => c.id === activeId)
  const services = pickServices(active.serviceIds)

  useSeo({
    title: 'Skin Concerns',
    description:
      'Explore treatments by skin concern — acne, hyperpigmentation, dull or dehydrated skin, uneven texture, signs of ageing and unwanted hair. Recommendations are made during consultation.',
    image: IMAGES.serum.src,
  })

  return (
    <>
      <PageHero
        eyebrow="Skin Concerns"
        title={
          <>
            Start with <em className="italic text-mint-ink">your</em> skin.
          </>
        }
        lead="Explore treatments related to common skin concerns. This is a starting point for conversation — not a diagnosis. Your consultation determines what is right for you."
        image={IMAGES.serum}
      />

      <section className="bg-white py-16 md:py-24">
        <div className="container-luxe grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Concern selector */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <h2 className="eyebrow mb-6 text-mint-ink" id="concern-list-label">
                Choose a concern
              </h2>
              <div
                role="tablist"
                aria-labelledby="concern-list-label"
                aria-orientation="vertical"
                className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:border-t lg:border-line lg:px-0"
              >
                {SKIN_CONCERNS.map((c) => {
                  const selected = c.id === activeId
                  return (
                    <button
                      key={c.id}
                      id={`tab-${c.id}`}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls="concern-panel"
                      onClick={() => setActiveId(c.id)}
                      className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors duration-300 lg:flex lg:items-center lg:justify-between lg:rounded-none lg:border-0 lg:border-b lg:border-line lg:px-0 lg:py-5 lg:text-left lg:font-serif lg:text-2xl ${
                        selected
                          ? 'border-ink bg-ink text-white lg:bg-transparent lg:text-mint-ink'
                          : 'border-line text-ink hover:border-turquoise lg:hover:text-mint-ink'
                      }`}
                    >
                      {c.title}
                      <span
                        aria-hidden="true"
                        className={`hidden h-px bg-gold transition-[width] duration-500 lg:block ${selected ? 'w-10' : 'w-0'}`}
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Panel */}
          <div id="concern-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`} className="lg:col-span-8">
            <m.div
              key={active.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="display-md text-ink">{active.title}</h2>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-stone">{active.summary}</p>
              <p className="mt-8 text-[0.65rem] font-semibold uppercase tracking-[0.26em] text-mint-ink">
                Related treatments · {services.length}
              </p>
              <ul className="mt-5 grid gap-5 md:grid-cols-2">
                {services.map((s) => (
                  <li key={s.id}>
                    <ServiceCard service={s} />
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-col gap-6 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
                <p className="max-w-md text-stone">Unsure which is right for you? Tell us about your skin.</p>
                <WhatsAppButton
                  message={`Hello Premium Skin, I would like a consultation about ${active.title.toLowerCase()}. Kindly provide more information about availability.`}
                >
                  Discuss {active.title}
                </WhatsAppButton>
              </div>
            </m.div>
          </div>
        </div>

        <div className="container-luxe">
          <ConsultationNote className="mt-16">
            This page does not diagnose skin conditions. Treatment suitability and final recommendations are
            determined during a professional consultation, and results vary by individual.
          </ConsultationNote>
        </div>
      </section>

      <FinalCta />
    </>
  )
}
