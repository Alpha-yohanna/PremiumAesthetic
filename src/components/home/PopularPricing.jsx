import Reveal from '../ui/Reveal'
import Button from '../ui/Button'
import ServiceCard from '../ui/ServiceCard'
import SectionHeading from '../ui/SectionHeading'
import { pickServices, CATEGORY_BY_ID } from '../../data/services'
import { POPULAR_SERVICE_IDS } from '../../data/content'

const services = pickServices(POPULAR_SERVICE_IDS)

export default function PopularPricing() {
  return (
    <section className="section bg-white" aria-labelledby="pricing-title">
      <div className="container-luxe">
        <SectionHeading
          align="center"
          eyebrow="Popular Treatments"
          title={<span id="pricing-title">Transparent, considered pricing.</span>}
          lead="A selection of our most requested treatments. All prices are in Naira (NGN)."
        />

        <ul className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal as="li" key={s.id} delay={(i % 3) * 0.06}>
              <ServiceCard service={s} eyebrow={s.group ?? CATEGORY_BY_ID[s.categories.find((c) => c !== 'featured')]?.label} />
            </Reveal>
          ))}
        </ul>

        <Reveal className="mt-14 flex flex-col items-center gap-5 text-center">
          <Button to="/treatments" variant="dark">
            View All Treatments
          </Button>
          <p className="max-w-md text-xs text-stone">
            A consultation is a prerequisite for treatments. Final recommendations are made during your consultation.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
