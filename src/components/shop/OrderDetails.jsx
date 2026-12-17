import { formatNaira } from '../../lib/format'

export const ORDER_STATUS_LABELS = {
  pending_payment: 'Awaiting payment',
  paid: 'Payment confirmed',
  payment_failed: 'Payment unsuccessful',
  processing: 'Being prepared',
  shipped: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

const fmtDate = (iso) =>
  new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }).format(new Date(iso))

export function StatusPill({ status }) {
  const tone =
    status === 'payment_failed' || status === 'cancelled'
      ? 'bg-danger/10 text-danger'
      : status === 'pending_payment'
        ? 'bg-champagne text-gold-ink'
        : 'bg-mint text-mint-ink'
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] ${tone}`}>
      {ORDER_STATUS_LABELS[status] ?? status}
    </span>
  )
}

/** Customer-facing order summary (from the API's public order shape). */
export default function OrderDetails({ order }) {
  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="field-label text-stone">Order reference</p>
          <p className="mt-1 font-mono text-lg font-semibold tracking-wide text-ink">{order.reference}</p>
        </div>
        <StatusPill status={order.status} />
      </div>

      <ul className="mt-6 divide-y divide-line border-y border-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 py-3 text-[0.95rem]">
            <span className="text-ink">
              {i.name} <span className="text-stone">× {i.qty}</span>
            </span>
            <span className="tabular-nums">{formatNaira(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 text-[0.95rem]">
        <div className="flex justify-between">
          <dt className="text-stone">Subtotal</dt>
          <dd className="tabular-nums">{formatNaira(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-stone">Delivery · {order.shipping.state}</dt>
          <dd className="tabular-nums">{formatNaira(order.delivery)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 font-semibold">
          <dt>Total</dt>
          <dd className="font-serif text-xl tabular-nums">{formatNaira(order.total)}</dd>
        </div>
      </dl>

      <h3 className="field-label mt-8">Order history</h3>
      <ol className="mt-4 space-y-3 border-l border-gold/60 pl-5">
        {order.history.map((h, i) => (
          <li key={i} className="relative text-[0.95rem]">
            <span aria-hidden="true" className="absolute -left-[1.6rem] top-2 size-2.5 rounded-full bg-gold" />
            <span className="font-medium text-ink">{ORDER_STATUS_LABELS[h.status] ?? h.status}</span>
            <span className="block text-sm text-stone">{fmtDate(h.at)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
