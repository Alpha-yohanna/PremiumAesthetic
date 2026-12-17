import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import ProductVisual from '../shop/ProductVisual'
import QuantityStepper from '../shop/QuantityStepper'
import { useCart } from '../../state/CartContext'
import { formatNaira } from '../../lib/format'
import { DELIVERY, MAX_QTY_PER_ITEM } from '../../shared/commerce'

export function CartLine({ line, compact = false, onNavigate }) {
  const { setQty, remove } = useCart()
  const { product, qty } = line
  const max = Math.min(product.stock, MAX_QTY_PER_ITEM)
  return (
    <li className="flex gap-4 py-5">
      <Link
        to={`/shop/${product.id}`}
        onClick={onNavigate}
        className={`block shrink-0 overflow-hidden bg-mist ${compact ? 'h-24 w-20' : 'h-32 w-26 md:h-36 md:w-28'}`}
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductVisual product={product} sizes="112px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/shop/${product.id}`} onClick={onNavigate} className="font-serif text-lg leading-snug text-ink hover:text-mint-ink">
              {product.name}
            </Link>
            <p className="mt-0.5 text-sm text-stone">
              {formatNaira(product.price)}
              {product.size && ` · ${product.size}`}
            </p>
          </div>
          <p className="shrink-0 font-semibold tabular-nums text-ink">{formatNaira(line.lineTotal)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <QuantityStepper size="sm" value={qty} max={max} onChange={(q) => setQty(product.id, q)} label={`Quantity of ${product.name}`} />
          <button
            type="button"
            onClick={() => remove(product.id)}
            className="inline-flex h-10 items-center gap-1.5 px-2 text-sm text-stone underline-offset-4 hover:text-danger hover:underline"
          >
            <Trash2 className="size-4" aria-hidden="true" strokeWidth={1.5} />
            Remove<span className="sr-only"> {product.name}</span>
          </button>
        </div>
        {qty >= max && <p className="mt-2 text-xs text-gold-ink">Maximum available quantity reached.</p>}
      </div>
    </li>
  )
}

/** Subtotal / delivery / total. `state` = chosen delivery state (optional). */
export function CartTotals({ state, className = '' }) {
  const { totals } = useCart()
  const { subtotal, delivery, total } = totals(state)
  return (
    <dl className={`space-y-3 text-[0.95rem] ${className}`}>
      <div className="flex justify-between gap-4">
        <dt className="text-stone">Subtotal</dt>
        <dd className="font-semibold tabular-nums text-ink">{formatNaira(subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-stone">
          Delivery{state && <span className="text-stone"> · {state}</span>}
          {DELIVERY.provisional && <span className="block text-xs text-gold-ink">Provisional rate — to be confirmed</span>}
        </dt>
        <dd className="text-right font-semibold tabular-nums text-ink">
          {delivery == null ? <span className="text-sm font-normal text-stone">Calculated at checkout</span> : delivery === 0 ? 'Free' : formatNaira(delivery)}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
        <dt className="font-semibold text-ink">Total</dt>
        <dd className="font-serif text-2xl font-semibold tabular-nums text-ink">
          {total == null ? formatNaira(subtotal) : formatNaira(total)}
          {total == null && <span className="block text-right font-sans text-xs font-normal text-stone">+ delivery</span>}
        </dd>
      </div>
    </dl>
  )
}

export function UnavailableItems() {
  const { unavailable, remove } = useCart()
  if (!unavailable.length) return null
  return (
    <div role="status" className="border border-gold/50 bg-champagne/40 px-4 py-3 text-sm text-ink">
      {unavailable.length === 1 ? 'One item' : `${unavailable.length} items`} in your cart is no longer available.{' '}
      <button type="button" className="font-semibold underline underline-offset-4" onClick={() => unavailable.forEach(remove)}>
        Remove
      </button>
    </div>
  )
}
