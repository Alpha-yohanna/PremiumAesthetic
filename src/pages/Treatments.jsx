import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import ConsultationNote from '../components/ui/ConsultationNote'
import Button from '../components/ui/Button'
import TreatmentCatalogue from '../components/treatments/TreatmentCatalogue'
import FinalCta from '../components/home/FinalCta'
import { IMAGES } from '../config/images'
import { SERVICES } from '../data/services'

export default function Treatments() {
  useSeo({
    title: 'Treatments & Prices',
    description:
      'Explore the full Premium Skin treatment menu with NGN prices: facials, acne treatments, chemical peels, depigmenting treatments, laser, mesotherapy, Botox, fillers and more.',
    image: IMAGES.facialMask.src,
  })

  return (
    <>
      <PageHero
        eyebrow="Treatment Menu"
        title={
          <>
            Treatments for <em className="italic text-mint-ink">every</em> skin journey.
          </>
        }
        lead={`Browse our complete menu of ${SERVICES.length} treatments. Search or filter by category, view the details of each treatment, then book your appointment online.`}
        image={IMAGES.facialMask}
      >
        <Button to="/book?treatment=consultation-in-clinic">Book a Consultation</Button>
      </PageHero>

      <section className="bg-white pb-24 md:pb-32">
        <div className="container-luxe">
          <ConsultationNote className="mt-10 mb-2" />
          <TreatmentCatalogue />
        </div>
      </section>

      <FinalCta
        title={
          <>
            Not sure where to <em className="italic">begin?</em>
          </>
        }
        text="Book a consultation and we will recommend the treatments best suited to your skin and goals."
        button="Book a Consultation"
      />
    </>
  )
}
