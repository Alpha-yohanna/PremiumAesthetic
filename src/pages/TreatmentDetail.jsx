import { Link, useParams } from 'react-router-dom'
import { Clock, CalendarRange, Tag } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import Img from '../components/ui/Img'
import Button from '../components/ui/Button'
import Reveal from '../components/ui/Reveal'
import ServiceCard from '../components/ui/ServiceCard'
import ConsultationNote from '../components/ui/ConsultationNote'
import WhatsAppButton from '../components/ui/WhatsAppButton'
import FinalCta from '../components/home/FinalCta'
import { CATEGORY_BY_ID, SERVICE_BY_ID, servicesIn, serviceTitle } from '../data/services'
import { JOURNEY } from '../data/content'
import { imageForService } from '../config/images'
import { priceParts } from '../lib/format'

export default function TreatmentDetail() {
  const { id } = useParams()
  const service = SERVICE_BY_ID[id]
  const title = service ? serviceTitle(service) : 'Treatment'
  const primary = service ? (service.categories.find((c) => c !== 'featured') ?? service.categories[0]) : null
  const category = primary ? CATEGORY_BY_ID[primary] : null

  useSeo({
    title: service ? `${title} — Price & Details` : 'Treatment not found',
    description: service
      ? `${title} at Premium Skin Aesthetics: ${service.duration}, ${priceParts(service.price).text}. ${service.description ?? ''}`.trim()
      : 'This treatment could not be found.',
    image: service ? imageForService(service).src : undefined,
  })

  if (!service) {
    return (
      <section className="flex min-h-[70svh] items-center bg-mist pt-24">
        <div className="container-luxe text-center">
          <h1 className="display-lg text-ink">Treatment not found.</h1>
          <Button to="/treatments" variant="dark" className="mt-9">
            View All Treatments
          </Button>
        </div>
      </section>
    )
  }

  const price = priceParts(service.price)
  const related = servicesIn(primary).filter((s) => s.id !== service.id).slice(0, 3)

  return (
    <>
      <section className="bg-mist pb-16 pt-24 md:pb-24 md:pt-32">
        <div className="container-luxe">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-stone">
            <ol className="flex flex-wrap gap-1.5">
              <li>
                <Link to="/treatments" className="hover:text-ink">
                  Treatments
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to={`/treatments?category=${primary}`} className="hover:text-ink">
                  {category?.label}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ink">
                {service.name}
              </li>
            </ol>
          </nav>

          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-7">
              <p className="eyebrow text-mint-ink">{service.group ?? category?.label}</p>
              <h1 className="mt-5 text-[clamp(2.5rem,5vw,4.25rem)] text-ink">{service.name}</h1>
              {service.description && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone">{service.description}</p>}
              {service.note && <p className="mt-4 max-w-2xl border-l border-gold pl-4 italic text-stone">{service.note}</p>}

              <dl className="mt-10 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3">
                <div className="bg-white p-5">
                  <dt className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-stone">
                    <Tag className="size-3.5 text-gold" aria-hidden="true" /> Price
                  </dt>
                  <dd className="mt-2 font-serif text-2xl font-semibold text-ink">
                    {price.prefix && <span className="mr-1 font-sans text-sm font-normal text-stone">{price.prefix}</span>}
                    {price.amount}
                    {price.unit && <span className="ml-1 font-sans text-sm font-normal text-stone">{price.unit}</span>}
                  </dd>
                </div>
                <div className="bg-white p-5">
                  <dt className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-stone">
                    <Clock className="size-3.5 text-gold" aria-hidden="true" /> Duration
                  </dt>
                  <dd className="mt-2 font-serif text-2xl text-ink">{service.duration}</dd>
                </div>
                {service.package && (
                  <div className="bg-white p-5">
                    <dt className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-stone">
                      <CalendarRange className="size-3.5 text-gold" aria-hidden="true" /> Package
                    </dt>
                    <dd className="mt-2 font-serif text-2xl text-ink">{service.package}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Button to={`/book?treatment=${service.id}`} variant="dark">
                  Book Appointment
                </Button>
                <WhatsAppButton treatment={title} variant="outline" showIcon>
                  Ask on WhatsApp
                </WhatsAppButton>
              </div>
            </Reveal>

            <Reveal delay={0.1} className="relative aspect-[4/5] overflow-hidden lg:col-span-5">
              <Img {...imageForService(service)} sizes="(min-width:1024px) 38vw, 100vw" priority />
              <span aria-hidden="true" className="absolute inset-4 border border-white/50" />
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section bg-cream">
        <div className="container-luxe grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            {category?.intro && (
              <>
                <p className="eyebrow text-mint-ink">About {category.label}</p>
                <p className="mt-6 font-serif text-2xl leading-relaxed text-ink">{category.intro}</p>
              </>
            )}
            <ConsultationNote className="mt-8" />
          </div>
          <div className="lg:col-span-7">
            <h2 className="display-md text-ink">What to expect.</h2>
            <ol className="mt-8">
              {JOURNEY.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[3rem_1fr] border-t border-line py-6">
                  <span className="font-serif text-xl italic text-gold">0{i + 1}</span>
                  <div>
                    <h3 className="font-serif text-2xl text-ink">{s.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-stone">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-stone">Detailed aftercare and preparation guidance is provided during your consultation.</p>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section bg-mist" aria-labelledby="related-treatments">
          <div className="container-luxe">
            <h2 id="related-treatments" className="display-md text-ink">
              More in {category?.label}
            </h2>
            <ul className="mt-10 grid gap-5 md:grid-cols-3">
              {related.map((s) => (
                <li key={s.id}>
                  <ServiceCard service={s} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <FinalCta />
    </>
  )
}
