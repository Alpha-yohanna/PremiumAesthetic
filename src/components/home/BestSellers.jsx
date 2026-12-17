import Reveal from '../ui/Reveal'
import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import ProductCard, { ProductCardSkeleton } from '../shop/ProductCard'
import { useCatalog } from '../../state/CatalogContext'

export default function BestSellers() {
  const { products, loading } = useCatalog()
  const picks = (products ?? []).filter((p) => p.bestseller).slice(0, 4)
  const list = picks.length ? picks : (products ?? []).slice(0, 4)

  return (
    <section className="section bg-cream" aria-labelledby="bestsellers-title">
      <div className="container-luxe">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="The Skincare Shop"
            title={
              <span id="bestsellers-title">
                Best-selling <em className="italic text-mint-ink">skincare.</em>
              </span>
            }
            lead="Considered essentials to continue your results at home — delivered across Nigeria."
          />
          <Reveal className="shrink-0">
            <Button to="/shop" variant="outline">
              Shop All Products
            </Button>
          </Reveal>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }, (_, i) => (
                <li key={i}>
                  <ProductCardSkeleton />
                </li>
              ))
            : list.map((p, i) => (
                <Reveal as="li" key={p.id} delay={i * 0.06}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
        </ul>
      </div>
    </section>
  )
}
