import { Link } from 'react-router-dom'
import { ShoppingBag, Check } from 'lucide-react'
import ProductVisual from './ProductVisual'
import { useCart } from '../../state/CartContext'
import { formatNaira } from '../../lib/format'
import { useCatalog } from '../../state/CatalogContext'

export function StockNote({ stock, className = '' }) {
  if (stock <= 0) return <span className={`text-danger ${className}`}>Out of stock</span>
  if (stock <= 5) return <span className={`text-gold-ink ${className}`}>Only {stock} left</span>
  return null
}

export function SampleBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-gold/50 bg-cream/95 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-gold-ink ${className}`}
      title="Placeholder product — to be replaced with the real catalogue"
    >
      Sample product
    </span>
  )
}

/** Premium product tile: image, category, name, NGN price, add to cart. */
export default function ProductCard({ product, priority = false }) {
  const { add, qtyOf } = useCart()
  const { categoryById } = useCatalog()
  const soldOut = product.stock <= 0
  const inCart = qtyOf(product.id)
  const href = `/shop/${product.id}`

  return (
    <article className="group relative flex h-full min-w-0 flex-col">
      <Link to={href} className="relative block aspect-[4/5] overflow-hidden bg-mist" aria-label={product.name} tabIndex={-1}>
        <div className="h-full w-full transition-transform duration-[1.2s] ease-(--ease-luxe) group-hover:scale-[1.04]">
          <ProductVisual product={product} priority={priority} />
        </div>
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {product.bestseller && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-white">
              Best seller
            </span>
          )}
          {product.placeholder && <SampleBadge />}
        </div>
        {soldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-cream/90 py-2 text-center text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ink">
            Out of stock
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col pt-5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-mint-ink">
          {categoryById[product.category]?.label}
          {product.size && <span className="text-stone"> · {product.size}</span>}
        </p>
        <h3 className="mt-2 font-serif text-[1.3rem] leading-snug text-ink md:text-[1.4rem]">
          <Link to={href} className="transition-colors duration-300 hover:text-mint-ink">
            {product.name}
          </Link>
        </h3>
        {product.shortDescription && (
          <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-stone">{product.shortDescription}</p>
        )}
        <div className="mt-auto pt-4">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-serif text-[1.3rem] font-semibold text-ink">{formatNaira(product.price)}</span>
            <StockNote stock={product.stock} className="text-xs font-medium" />
          </p>
          <button
            type="button"
            disabled={soldOut}
            onClick={() => add(product.id, 1)}
            aria-label={soldOut ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white transition-[background-color,color,transform] duration-300 hover:bg-turquoise hover:text-ink active:scale-95 disabled:cursor-not-allowed disabled:bg-line disabled:text-stone"
          >
            {inCart ? <Check className="size-4" aria-hidden="true" /> : <ShoppingBag className="size-4" aria-hidden="true" />}
            {soldOut ? 'Sold out' : inCart ? `In cart (${inCart})` : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skeleton aspect-[4/5]" />
      <div className="skeleton mt-5 h-3 w-24" />
      <div className="skeleton mt-3 h-6 w-3/4" />
      <div className="skeleton mt-6 h-11 w-full" />
    </div>
  )
}
