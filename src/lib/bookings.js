export const formatBookingDate = (d) =>
  new Intl.DateTimeFormat('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`))

/** Payment can still be completed for this booking. */
export const canPay = (b) => b.status === 'requested' && ['pending', 'failed', 'cancelled'].includes(b.paymentStatus) && Boolean(b.paymentReference)

/** One customer-friendly status from the booking and payment states. */
export function bookingStatus(b) {
  if (b.status === 'cancelled') return { label: 'Cancelled', tone: 'bad' }
  if (b.status === 'completed') return { label: 'Completed', tone: 'good' }
  if (b.status === 'no_show') return { label: 'Missed', tone: 'bad' }
  if (b.status === 'confirmed') return { label: 'Confirmed', tone: 'good' }
  if (b.paymentStatus === 'pending') return { label: 'Awaiting payment', tone: 'wait' }
  if (b.paymentStatus === 'failed') return { label: 'Payment unsuccessful', tone: 'bad' }
  if (b.paymentStatus === 'cancelled') return { label: 'Payment not completed', tone: 'bad' }
  if (b.paymentStatus === 'review') return { label: 'Payment being checked', tone: 'wait' }
  if (b.paymentStatus === 'paid') return { label: 'Paid · time to be confirmed', tone: 'good' }
  return { label: 'Awaiting confirmation', tone: 'wait' }
}
