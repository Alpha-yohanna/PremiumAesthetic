import useSeo from '../hooks/useSeo'
import HeroVideo from '../components/home/HeroVideo'
import BrandIntro from '../components/home/BrandIntro'
import FeaturedTreatments from '../components/home/FeaturedTreatments'
import BestSellers from '../components/home/BestSellers'
import WhyChoose from '../components/home/WhyChoose'
import Experience from '../components/home/Experience'
import Testimonials from '../components/home/Testimonials'
import GalleryPreview from '../components/home/GalleryPreview'
import FinalCta from '../components/home/FinalCta'
import Newsletter from '../components/home/Newsletter'

// Note: HeroInstagram, PopularPricing and SocialSection from the previous homepage
// are kept in components/home/ and can be re-added here at any time.
export default function Home() {
  useSeo({
    title: 'Skincare Treatments & Skincare Shop',
    description:
      'Premium Skin Aesthetics offers personalised skincare treatments, laser, peels and aesthetic injectables, plus a curated skincare shop with delivery across Nigeria.',
  })

  return (
    <>
      <HeroVideo />
      <BrandIntro />
      <FeaturedTreatments />
      <BestSellers />
      <WhyChoose />
      <Experience />
      <Testimonials />
      <GalleryPreview />
      <FinalCta />
      <Newsletter />
    </>
  )
}
