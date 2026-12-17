import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, ShoppingBag, Truck, ShieldCheck } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import ProductVisual from '../components/shop/ProductVisual'
import ProductCard, { SampleBadge, StockNote } from '../components/shop/ProductCard'
import QuantityStepper from '../components/shop/QuantityStepper'
import Button from '../components/ui/Button'
import Reveal from '../components/ui/Reveal'
import { useCatalog } from '../state/CatalogContext'
import { useCart } from '../state/CartContext'
import { formatNaira } from '../lib/format'
import { MAX_QTY_PER_ITEM } from '../shared/commerce'

function Detail({ title, children }) {
  return (
    <details className="group border-b border-line" open={title === 'Description'}>
      <summary className="flex cursor-pointer list-none items-center justify-between py-5 font-serif text-xl text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronRight className="size-4 text-gold transition-transform duration-300 group-open:rotate-90" aria-hidden="true" />
      </summary>
      <div className="pb-6 leading-relaxed text-stone">{children}</div>
    </details>
  )
}

const Pending = () => <span className="italic">To be supplied by Premium Skin Aesthetics.</span>

export default function Product() {
  const { id } = useParams()
  const { byId, products, loading, categoryById } = useCatalog()
  const { add, qtyOf } = useCart()
  const [qty, setQty] = useState(1)
  const product = byId[id]

  useSeo({
    title: product?.name ?? 'Product',
    description: product?.shortDescription ?? 'Skincare from Premium Skin Aesthetics.',
  })

  if (loading) {
    return (
      <div className="container-luxe grid gap-10 pb-24 pt-28 md:grid-cols-2 md:pt-36" aria-busy="true">
        <div className="skeleton aspect-[4/5]" />
        <div className="space-y-4">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-12 w-3/4" />
          <div className="skeleton h-8 w-40" />
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <section className="flex min-h-[70svh] items-center bg-mist pt-24">
        <div className="container-luxe text-center">
          <p className="eyebrow justify-center text-mint-ink">Shop</p>
          <h1 className="display-lg mt-5 text-ink">Product not found.</h1>
          <p className="mx-auto mt-4 max-w-md text-stone">This product may have been removed or is no longer available.</p>
          <Button to="/shop" variant="dark" className="mt-9">
            Back to Shop
          </Button>
        </div>
      </section>
    )
  }

  const category = categoryById[product.category]
  const max = Math.min(product.stock, MAX_QTY_PER_ITEM) - qtyOf(product.id)
  const soldOut = product.stock <= 0
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)

  return (
    <>
      <section className="bg-cream pb-20 pt-24 md:pb-28 md:pt-32">
        <div className="container-luxe">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-stone">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link to="/shop" className="hover:text-ink">
                  Shop
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to={`/shop?category=${product.category}`} className="hover:text-ink">
                  {category?.label}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ink">
                {product.name}
              </li>
            </ol>
          </nav>

          <div className="grid gap-10 md:grid-cols-2 lg:gap-20">
            <Reveal className="relative aspect-[4/5] overflow-hidden bg-mist md:sticky md:top-28 md:self-start">
              <ProductVisual product={product} sizes="(min-width:768px) 50vw, 100vw" priority />
              {product.placeholder && <SampleBadge className="absolute left-4 top-4" />}
            </Reveal>

            <div>
              <p className="eyebrow text-mint-ink">{category?.label}</p>
              <h1 className="mt-4 text-[clamp(2.25rem,4.2vw,3.5rem)] text-ink">{product.name}</h1>
              {product.size && <p className="mt-2 text-stone">{product.size}</p>}
              <p className="mt-6 font-serif text-3xl font-semibold text-ink">{formatNaira(product.price)}</p>
              <StockNote stock={product.stock} className="mt-1 block text-sm font-medium" />
              {product.shortDescription && <p className="mt-6 text-lg leading-relaxed text-stone">{product.shortDescription}</p>}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {!soldOut && max > 0 && <QuantityStepper value={Math.min(qty, max)} max={max} onChange={setQty} />}
                <button
                  type="button"
                  disabled={soldOut || max <= 0}
                  onClick={() => {
                    add(product.id, Math.min(qty, max))
                    setQty(1)
                  }}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-3 bg-ink px-8 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-turquoise hover:text-ink active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-stone sm:flex-none"
                >
                  <ShoppingBag className="size-4" aria-hidden="true" />
                  {soldOut ? 'Out of Stock' : max <= 0 ? 'Maximum in Cart' : 'Add to Cart'}
                </button>
              </div>
              {qtyOf(product.id) > 0 && (
                <p className="mt-3 text-sm text-mint-ink">
                  {qtyOf(product.id)} in your cart ·{' '}
                  <Link to="/cart" className="underline underline-offset-4">
                    View cart
                  </Link>
                </p>
              )}

              <ul className="mt-8 grid gap-3 border-y border-line py-6 text-[0.95rem] text-stone sm:grid-cols-2">
                <li className="flex items-center gap-3">
                  <Truck className="size-5 text-gold" strokeWidth={1.25} aria-hidden="true" /> Delivery across Nigeria
                </li>
                <li className="flex items-center gap-3">
                  <ShieldCheck className="size-5 text-gold" strokeWidth={1.25} aria-hidden="true" /> Secure online payment
                </li>
              </ul>

              <div className="mt-4">
                <Detail title="Description">{product.description || <Pending />}</Detail>
                <Detail title="How to use">{product.howToUse || <Pending />}</Detail>
                <Detail title="Ingredients">{product.ingredients || <Pending />}</Detail>
              </div>
              <p className="mt-6 text-sm leading-relaxed text-stone">
                Unsure whether a product suits your skin?{' '}
                <Link to="/book?treatment=consultation-in-clinic" className="font-medium text-mint-ink underline underline-offset-4">
                  Book a consultation
                </Link>{' '}
                and we’ll recommend a routine for you.
              </p>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section bg-mist pt-20" aria-labelledby="related-title">
          <div className="container-luxe">
            <h2 id="related-title" className="display-md text-ink">
              You may also <em className="italic text-mint-ink">like.</em>
            </h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}
