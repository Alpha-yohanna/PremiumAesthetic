import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import Reveal from '../components/ui/Reveal'
import Img from '../components/ui/Img'
import Button from '../components/ui/Button'
import { InstagramIcon } from '../components/ui/BrandIcons'
import FinalCta from '../components/home/FinalCta'
import { GALLERY } from '../data/content'
import { IMAGES } from '../config/images'
import { SOCIAL } from '../config/site'

const RATIOS = ['aspect-[4/5]', 'aspect-[3/4]', 'aspect-square', 'aspect-[4/5]', 'aspect-[3/4]', 'aspect-[4/5]', 'aspect-[3/4]', 'aspect-square']

function Lightbox({ index, onClose, onStep }) {
  const ref = useRef(null)
  const item = GALLERY[index]

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal() // native focus trap + Escape
    const onKey = (e) => {
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStep])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-label={item.caption}
      className="m-0 h-full max-h-none w-full max-w-none bg-ink/95 p-0 text-white backdrop:bg-ink/80"
    >
      <div className="flex h-full flex-col items-center justify-center gap-5 px-4 py-16 md:px-20">
        <img src={item.src} alt={item.alt} className="max-h-[78vh] w-auto max-w-full object-contain" />
        <p className="font-serif text-2xl italic">{item.caption}</p>
      </div>
      <button type="button" onClick={() => ref.current.close()} aria-label="Close" className="absolute right-4 top-4 grid size-12 place-items-center text-white/80 hover:text-white">
        <X className="size-6" strokeWidth={1.25} />
      </button>
      <button type="button" onClick={() => onStep(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center text-white/80 hover:text-white md:left-6">
        <ChevronLeft className="size-7" strokeWidth={1.25} />
      </button>
      <button type="button" onClick={() => onStep(1)} aria-label="Next image" className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center text-white/80 hover:text-white md:right-6">
        <ChevronRight className="size-7" strokeWidth={1.25} />
      </button>
    </dialog>
  )
}

export default function Gallery() {
  const [open, setOpen] = useState(null)
  const step = useCallback((d) => setOpen((i) => (i + d + GALLERY.length) % GALLERY.length), [])

  useSeo({
    title: 'Gallery',
    description: 'A visual journey through Premium Skin — our treatments, environment and approach to skincare.',
    image: IMAGES.massage.src,
  })

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title={
          <>
            The Premium Skin <em className="italic text-mint-ink">world.</em>
          </>
        }
        lead="A glimpse into our treatments, environment and approach to skincare."
      >
        <Button href={SOCIAL.instagram.url} variant="outline">
          <InstagramIcon className="size-4" /> More on Instagram
        </Button>
      </PageHero>

      <section className="bg-white py-16 md:py-24">
        <div className="container-luxe">
          <ul className="columns-2 gap-3 md:columns-3 md:gap-5">
            {GALLERY.map((item, i) => (
              <Reveal as="li" key={item.src} delay={(i % 3) * 0.06} className="mb-3 break-inside-avoid md:mb-5">
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  className={`group relative block w-full overflow-hidden ${RATIOS[i % RATIOS.length]}`}
                  aria-label={`View image: ${item.caption}`}
                >
                  <Img
                    {...item}
                    sizes="(min-width:768px) 32vw, 50vw"
                    className="transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.04]"
                  />
                  <span className="absolute inset-0 bg-linear-to-t from-ink/60 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <span className="absolute bottom-0 left-0 p-4 text-left opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-mint">{item.tag}</span>
                    <span className="mt-1 block font-serif text-xl italic text-white">{item.caption}</span>
                  </span>
                </button>
              </Reveal>
            ))}
          </ul>
          <p className="mt-8 text-xs text-stone">Imagery is illustrative and does not depict client treatment results.</p>
        </div>
      </section>

      {open !== null && <Lightbox index={open} onClose={() => setOpen(null)} onStep={step} />}

      <FinalCta />
    </>
  )
}
