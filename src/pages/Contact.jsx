import { useState } from 'react'
import { ArrowUpRight, Send } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import Reveal from '../components/ui/Reveal'
import ConsultationNote from '../components/ui/ConsultationNote'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../components/ui/BrandIcons'
import { IMAGES } from '../config/images'
import { SOCIAL } from '../config/site'
import { CATEGORIES } from '../data/services'
import { whatsappUrl, GENERAL_MESSAGE } from '../lib/whatsapp'

const CHANNELS = [
  { ...SOCIAL.whatsapp, Icon: WhatsAppIcon, url: whatsappUrl(GENERAL_MESSAGE), note: 'Enquiries & bookings' },
  { ...SOCIAL.instagram, Icon: InstagramIcon, note: 'Follow our work' },
  { ...SOCIAL.facebook, Icon: FacebookIcon, note: 'Updates & community' },
  { ...SOCIAL.tiktok, Icon: TikTokIcon, note: 'Skin education & more' },
]

const INTERESTS = ['Consultation', ...CATEGORIES.filter((c) => !['featured', 'consultation'].includes(c.id)).map((c) => c.label), 'Not sure yet']

const fieldCls =
  'mt-2 h-12 w-full border-0 border-b border-ink/20 bg-transparent text-[0.95rem] font-normal normal-case tracking-normal text-ink placeholder:text-stone/60 focus:border-turquoise focus:outline-none'

/** Composes a WhatsApp message from the form — no data is stored or sent anywhere else. */
function EnquiryComposer() {
  const [form, setForm] = useState({ name: '', interest: 'Consultation', timing: '', message: '' })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const onSubmit = (e) => {
    e.preventDefault()
    const lines = [
      `Hello Premium Skin, my name is ${form.name.trim()}.`,
      `I am interested in: ${form.interest}.`,
      form.timing.trim() && `Preferred day/time: ${form.timing.trim()}.`,
      form.message.trim(),
      'Kindly provide more information about availability.',
    ].filter(Boolean)
    window.open(whatsappUrl(lines.join('\n')), '_blank', 'noopener,noreferrer')
  }

  return (
    <form onSubmit={onSubmit} className="border border-line bg-white p-6 md:p-10">
      <p className="eyebrow mb-4 text-mint-ink">Send an Enquiry</p>
      <h2 className="font-serif text-4xl text-ink">Tell us about your skin goals.</h2>
      <p className="mt-3 text-sm text-stone">Your message opens in WhatsApp, ready to send to our team.</p>

      <div className="mt-8 grid gap-7 md:grid-cols-2">
        <label className="block text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-ink">
          Your name
          <input required autoComplete="name" value={form.name} onChange={set('name')} className={fieldCls} placeholder="Full name" />
        </label>
        <label className="block text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-ink">
          Interested in
          <select value={form.interest} onChange={set('interest')} className={`${fieldCls} cursor-pointer`}>
            {INTERESTS.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <label className="block text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-ink md:col-span-2">
          Preferred day / time <span className="font-normal normal-case tracking-normal text-stone">(optional)</span>
          <input value={form.timing} onChange={set('timing')} className={fieldCls} placeholder="e.g. Weekday mornings" />
        </label>
        <label className="block text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-ink md:col-span-2">
          Message <span className="font-normal normal-case tracking-normal text-stone">(optional)</span>
          <textarea
            rows={3}
            value={form.message}
            onChange={set('message')}
            className={`${fieldCls} h-auto resize-none py-3`}
            placeholder="Anything you would like us to know"
          />
        </label>
      </div>

      <button
        type="submit"
        className="mt-10 inline-flex h-12 w-full items-center justify-center gap-3 bg-ink px-7 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-white transition-colors duration-500 hover:bg-turquoise hover:text-ink sm:w-auto"
      >
        <Send className="size-4" aria-hidden="true" /> Continue on WhatsApp
      </button>
    </form>
  )
}

export default function Contact() {
  useSeo({
    title: 'Contact & Book a Consultation',
    description:
      'Contact Premium Skin Aesthetics on WhatsApp, book an appointment online, or follow us on Instagram, Facebook and TikTok.',
    image: IMAGES.spa.src,
  })

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={
          <>
            Let’s talk <em className="italic text-mint-ink">skin.</em>
          </>
        }
        lead="WhatsApp is the quickest way to reach our team for enquiries, consultations and bookings."
        image={IMAGES.spa}
      />

      <section className="section bg-mist">
        <div className="container-luxe grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Reveal>
              <h2 className="display-md text-ink">Connect with us.</h2>
              <ul className="mt-10 border-t border-line">
                {CHANNELS.map(({ label, handle, url, Icon, note }) => (
                  <li key={label} className="border-b border-line">
                    <a href={url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-5 py-6">
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-ink transition-colors duration-500 group-hover:bg-turquoise">
                        <Icon className="size-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.24em] text-mint-ink">
                          {label} · {note}
                        </span>
                        <span className="mt-1 block font-serif text-2xl text-ink">{handle}</span>
                      </span>
                      <ArrowUpRight className="size-5 text-stone transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-8 leading-relaxed text-stone">
                Message us on WhatsApp for appointment availability and clinic location details.
              </p>
              <ConsultationNote className="mt-8 bg-white" />
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-7">
            <EnquiryComposer />
          </Reveal>
        </div>
      </section>
    </>
  )
}
