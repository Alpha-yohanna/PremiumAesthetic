import Reveal from '../ui/Reveal'
import Button from '../ui/Button'
import Img from '../ui/Img'
import { WhatsAppIcon } from '../ui/BrandIcons'
import { IMAGES } from '../../config/images'
import { whatsappUrl, CONSULTATION_MESSAGE } from '../../lib/whatsapp'

/** Closing "Book an appointment" call to action — reused at the end of pages. */
export default function FinalCta({
  title = (
    <>
      Your Journey to <em className="italic text-mint-ink">Radiant Skin</em> Starts Here.
    </>
  ),
  text = 'Take the first step towards a more confident you. Book an appointment and our team will recommend the right treatment for your skin.',
  button = 'Book an Appointment',
  to = '/book',
}) {
  return (
    <section className="relative overflow-hidden bg-mint" aria-labelledby="cta-title">
      <span aria-hidden="true" className="gold-rings -right-24 -top-24 size-[26rem] lg:hidden" />
      <div className="grid lg:grid-cols-12">
        <div className="section container-luxe relative lg:col-span-7 lg:max-w-none lg:pl-[max(3.5rem,calc((100vw-84rem)/2+3.5rem))] lg:pr-16">
          <Reveal>
            <p className="eyebrow mb-6 text-mint-ink">Book an Appointment</p>
            <h2 id="cta-title" className="display-lg max-w-[16ch] text-ink">
              {title}
            </h2>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-ink/75">{text}</p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
              <Button to={to} variant="dark">
                {button}
              </Button>
              <a
                href={whatsappUrl(CONSULTATION_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-ink underline-offset-8 hover:underline"
              >
                <WhatsAppIcon className="size-4" /> Or chat on WhatsApp
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </Reveal>
        </div>
        <div className="relative hidden lg:col-span-5 lg:block">
          <Img {...IMAGES.spa} sizes="40vw" />
          <span aria-hidden="true" className="absolute inset-6 border border-white/60" />
        </div>
      </div>
    </section>
  )
}
