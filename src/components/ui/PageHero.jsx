import { m } from 'framer-motion'
import Img from './Img'

const EASE = [0.22, 1, 0.36, 1]

/** Editorial inner-page banner: copy on a mist surface, image on the right. */
export default function PageHero({ eyebrow, title, lead, image, children }) {
  return (
    <section className="relative overflow-hidden bg-mist pt-28 md:pt-36">
      <div className="container-luxe grid items-end gap-10 pb-14 md:pb-20 lg:grid-cols-12 lg:gap-16">
        <m.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE }}
        >
          <p className="eyebrow mb-6 text-mint-ink">{eyebrow}</p>
          <h1 className="display-xl text-ink">{title}</h1>
          {lead && <p className="mt-7 max-w-xl text-base text-stone md:text-lg">{lead}</p>}
          {children && <div className="mt-9 flex flex-wrap gap-3">{children}</div>}
        </m.div>
        {image && (
          <m.div
            className="relative hidden aspect-[4/5] max-h-[30rem] w-full overflow-hidden lg:col-span-5 lg:block"
            initial={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0% 0 0 0)' }}
            transition={{ duration: 1.3, ease: EASE, delay: 0.15 }}
          >
            <Img {...image} sizes="(min-width:1024px) 38vw, 0px" priority />
            <span aria-hidden="true" className="absolute inset-4 border border-white/50" />
          </m.div>
        )}
      </div>
      <div aria-hidden="true" className="container-luxe">
        <div className="h-px bg-linear-to-r from-gold/70 via-mint to-transparent" />
      </div>
    </section>
  )
}
