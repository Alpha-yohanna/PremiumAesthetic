import { BOOKING_PAYMENT_STATUSES, BOOKING_STATUSES, ORDER_STATUSES, PAYMENT_STATUSES, PRODUCT_STATUSES, STOCK_STATUSES } from '../../config/constants'

const TONES = {
  success: 'bg-[#e6f3ee] text-[#0b6b55] ring-[#bfe0d4]',
  warning: 'bg-[#fbf1df] text-[#8a5d12] ring-[#efd9ae]',
  danger: 'bg-[#f8e9e6] text-[#9a3a2e] ring-[#ecc9c2]',
  info: 'bg-[#eceefb] text-[#3f43a6] ring-[#d3d6f3]',
  accent: 'bg-champagne/60 text-gold-ink ring-[#e6d3b0]',
  neutral: 'bg-sand text-ink ring-line',
  muted: 'bg-[#f1f0ee] text-stone ring-[#e2e0dc]',
}

/** Status pill: always text + dot, never colour alone. */
export default function Badge({ tone = 'neutral', children, dot = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ring-1 ring-inset ${TONES[tone]} ${className}`}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />}
      {children}
    </span>
  )
}

const make = (map) =>
  function StatusBadge({ status, className }) {
    const s = map[status] ?? { label: status, tone: 'neutral' }
    return (
      <Badge tone={s.tone} className={className}>
        {s.label}
      </Badge>
    )
  }

export const OrderStatusBadge = make(ORDER_STATUSES)
export const PaymentStatusBadge = make(PAYMENT_STATUSES)
export const BookingStatusBadge = make(BOOKING_STATUSES)
export const BookingPaymentBadge = make(BOOKING_PAYMENT_STATUSES)
export const StockBadge = make(STOCK_STATUSES)
export const ProductStatusBadge = make(PRODUCT_STATUSES)

/** Small label marking demonstration-only data. */
export function DemoTag({ children = 'Demo data', className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-md border border-dashed border-gold/60 bg-champagne/30 px-2 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-gold-ink ${className}`}>
      {children}
    </span>
  )
}
