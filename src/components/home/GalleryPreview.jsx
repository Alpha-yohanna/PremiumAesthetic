import Reveal, { ImageReveal } from '../ui/Reveal'
import Img from '../ui/Img'
import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import { FacebookIcon, InstagramIcon } from '../ui/BrandIcons'
import { GALLERY } from '../../data/content'
import { SOCIAL } from '../../config/site'

// Asymmetric editorial grid (desktop) → simple two-column grid (mobile).
const LAYOUT = [
  'col-span-2 row-span-2 md:col-span-3 md:row-span-2',
  'md:col-span-2',
  'md:col-span-1 md:row-span-2',
  'md:col-span-2',
  'md:col-span-3',
  'col-span-2 md:col-span-3',
]

/** Instagram / social gallery. Tiles link to the Instagram profile. */
export default function GalleryPreview() {
  const items = GALLERY.slice(0, LAYOUT.length)
  return (
    <section className="section bg-white" aria-labelledby="gallery-title">
      <div className="container-luxe">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            eyebrow={SOCIAL.instagram.handle}
            title={
              <span id="gallery-title">
                Follow the <em className="italic text-mint-ink">Premium Skin</em> world.
              </span>
            }
            lead="Treatment moments, skincare insight and the latest from the clinic."
          />
          <Reveal className="flex shrink-0 flex-wrap gap-3">
            <Button href={SOCIAL.instagram.url} variant="dark">
              <InstagramIcon className="size-4" /> Instagram
            </Button>
            <Button href={SOCIAL.facebook.url} variant="outline">
              <FacebookIcon className="size-4" /> Facebook
            </Button>
          </Reveal>
        </div>

        <ul className="mt-14 grid auto-rows-[10rem] grid-cols-2 gap-3 md:auto-rows-[13rem] md:grid-cols-6 md:gap-4">
          {items.map((img, i) => (
            <li key={img.src} className={`group relative overflow-hidden ${LAYOUT[i]}`}>
              <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer" className="block h-full" aria-label={`${img.caption} — view on Instagram (opens in a new tab)`}>
                <ImageReveal className="h-full">
                  <Img
                    {...img}
                    sizes="(min-width:768px) 50vw, 100vw"
                    className="transition-transform duration-[1.4s] ease-(--ease-luxe) group-hover:scale-[1.04]"
                  />
                </ImageReveal>
                <span className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/35 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <InstagramIcon className="size-7 text-white" />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-stone">Imagery is illustrative and does not depict client treatment results.</p>
      </div>
    </section>
  )
}
