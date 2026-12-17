import { formatNaira } from '../../lib/format'
import { bookingStatus, formatBookingDate } from '../../lib/bookings'

const TONES = { good: 'bg-mint text-mint-ink', wait: 'bg-champagne text-gold-ink', bad: 'bg-danger/10 text-danger' }

export function BookingPill({ booking }) {
  const { label, tone } = bookingStatus(booking)
  return <span className={`inline-flex rounded-full px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] ${TONES[tone]}`}>{label}</span>
}

const PAYMENT_LABELS = {
  pending: 'Awaiting payment',
  paid: 'Paid',
  failed: 'Unsuccessful',
  cancelled: 'Not completed',
  review: 'Being checked',
}

/** Customer-facing appointment summary (from the API's public booking shape). */
export default function BookingDetails({ booking: b }) {
  const rows = [
    ['Treatment', b.treatmentName],
    [b.time ? 'Date & time' : 'Preferred', `${formatBookingDate(b.date)} · ${b.time ?? b.timeWindow}`],
    b.paymentStatus !== 'not_required' && ['Payment', PAYMENT_LABELS[b.paymentStatus] ?? b.paymentStatus],
    b.paymentReference && ['Payment reference', <span key="ref" className="break-all font-mono text-sm">{b.paymentReference}</span>],
  ].filter(Boolean)
  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="field-label text-stone">Booking reference</p>
          <p className="mt-1 font-mono text-lg font-semibold tracking-wide text-ink">{b.id}</p>
        </div>
        <BookingPill booking={b} />
      </div>
      <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-[0.95rem] sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="field-label text-stone">{label}</dt>
            <dd className="mt-1">{value}</dd>
          </div>
        ))}
      </dl>
      {b.paymentStatus !== 'not_required' && b.price != null && (
        <dl className="mt-5 flex justify-between border-t border-line pt-4 font-semibold">
          <dt>Total</dt>
          <dd className="font-serif text-xl tabular-nums">{formatNaira(b.price)}</dd>
        </dl>
      )}
    </div>
  )
}
