import { MessagesSquare, Sparkles, HandHeart, Gem } from 'lucide-react'
import Reveal from '../ui/Reveal'
import SectionHeading from '../ui/SectionHeading'

const POINTS = [
  {
    Icon: MessagesSquare,
    title: 'Personalised Skin Consultations',
    text: 'Every treatment begins with a one-to-one consultation to understand your skin, history and goals.',
  },
  {
    Icon: Sparkles,
    title: 'Advanced Aesthetic Treatments',
    text: 'From laser and mesotherapy to peels and injectables — a considered menu of modern treatments.',
  },
  {
    Icon: HandHeart,
    title: 'Professional Care',
    text: 'Attentive, unhurried care in a calm environment, with follow-up reviews after treatment.',
  },
  {
    Icon: Gem,
    title: 'A Commitment to Skin Confidence',
    text: 'Recommendations are guided by what is right for your skin — helping you feel confident in it.',
  },
]

export default function WhyChoose() {
  return (
    <section className="section bg-white" aria-labelledby="why-title">
      <div className="container-luxe">
        <SectionHeading
          align="center"
          eyebrow="Why Premium Skin"
          title={
            <span id="why-title">
              More Than Beauty. <em className="italic text-mint-ink">A Personalised</em> Skin Experience.
            </span>
          }
        />
        <ul className="mt-16 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4 md:mt-20">
          {POINTS.map(({ Icon, title, text }, i) => (
            <Reveal
              as="li"
              key={title}
              delay={i * 0.08}
              className="group border-b border-line px-2 py-10 sm:px-8 sm:[&:nth-child(odd)]:border-r lg:border-r lg:last:border-r-0 lg:py-14"
            >
              <span className="grid size-14 place-items-center rounded-full border border-gold/60 text-mint-ink transition-colors duration-500 group-hover:bg-mint group-hover:text-ink">
                <Icon className="size-5" strokeWidth={1.25} aria-hidden="true" />
              </span>
              <h3 className="mt-8 font-serif text-[1.55rem] leading-snug text-ink">{title}</h3>
              <p className="mt-3 text-[0.92rem] leading-relaxed text-stone">{text}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
