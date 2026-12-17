import { Link } from 'react-router-dom'
import { Clock, CalendarRange, ArrowRight } from 'lucide-react'
import Img from './Img'
import { priceParts } from '../../lib/format'
import { serviceTitle } from '../../data/services'
import { imageForService } from '../../config/images'

/** Treatment card: image, name, details, duration, NGN price, details + booking CTAs. */
export default function ServiceCard({ service, eyebrow, showImage = false }) {
  const price = priceParts(service.price)
  const title = serviceTitle(service)
  const label = eyebrow ?? service.group
  const detailsHref = `/treatments/${service.id}`

  return (
    <article className="group relative flex h-full flex-col border border-line bg-white transition-[border-color,box-shadow,transform] duration-500 ease-(--ease-luxe) hover:-translate-y-1 hover:border-turquoise/60 hover:shadow-[0_24px_48px_-32px_rgba(42,44,41,0.35)]">
      {/* champagne corner detail */}
      <span aria-hidden="true" className="absolute left-0 top-0 z-10 h-px w-10 bg-gold transition-[width] duration-700 ease-(--ease-luxe) group-hover:w-20" />

      {showImage && (
        <Link to={detailsHref} tabIndex={-1} aria-hidden="true" className="block aspect-[16/10] overflow-hidden bg-mist">
          <Img
            {...imageForService(service)}
            alt=""
            sizes="(min-width:1280px) 28vw, (min-width:640px) 45vw, 100vw"
            className="transition-transform duration-[1.2s] ease-(--ease-luxe) group-hover:scale-[1.04]"
          />
        </Link>
      )}

      <div className="flex flex-1 flex-col p-6 md:p-7">
        {label && <p className="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-mint-ink">{label}</p>}
        <h3 className="font-serif text-[1.45rem] leading-[1.2] text-ink">
          <Link to={detailsHref} className="transition-colors hover:text-mint-ink">
            {service.name}
          </Link>
        </h3>

        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.88rem] text-stone">
          <li className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5 text-gold" aria-hidden="true" strokeWidth={1.5} />
            <span className="sr-only">Duration:</span>
            {service.duration}
          </li>
          {service.package && (
            <li className="inline-flex items-center gap-1.5">
              <CalendarRange className="size-3.5 text-gold" aria-hidden="true" strokeWidth={1.5} />
              <span className="sr-only">Package:</span>
              {service.package === 'Package' ? 'Package' : `Package: ${service.package}`}
            </li>
          )}
        </ul>

        {service.description && <p className="mt-4 text-[0.95rem] leading-relaxed text-stone">{service.description}</p>}
        {service.note && (
          <p className="mt-3 border-l border-gold pl-3 text-[0.88rem] italic leading-relaxed text-stone">{service.note}</p>
        )}

        <p className="mt-auto pt-6 leading-none" aria-label={`Price: ${price.text}`}>
          {price.prefix && (
            <span className="mb-1.5 block text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-stone">{price.prefix}</span>
          )}
          <span className="font-serif text-[1.75rem] font-semibold text-ink">{price.amount}</span>
          {price.unit && <span className="ml-1.5 text-[0.85rem] text-stone">{price.unit}</span>}
        </p>

        <div className="mt-5 grid gap-2.5">
          <Link
            to={detailsHref}
            aria-label={`View details for ${title}`}
            className="inline-flex h-11 items-center justify-center gap-1.5 border border-ink/20 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-white"
          >
            View Details
          </Link>
          <Link
            to={`/book?treatment=${service.id}`}
            aria-label={`Book an appointment for ${title}`}
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-turquoise text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:bg-ink hover:text-white"
          >
            Book Appointment <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
