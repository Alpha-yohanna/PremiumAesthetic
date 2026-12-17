import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarCheck2, Clock, XCircle } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import SlimHeader from '../components/ui/SlimHeader'
import Button from '../components/ui/Button'
import { Notice } from '../components/ui/Field'
import BookingDetails from '../components/booking/BookingDetails'
import PaymentMethods from '../components/shop/PaymentMethods'
import { useCatalog } from '../state/CatalogContext'
import { api } from '../lib/api'
import { canPay } from '../lib/bookings'
import { returnedPayment } from '../lib/payments'
import { whatsappUrl } from '../lib/whatsapp'

const POLL_DELAYS = [0, 3000, 5000, 8000, 12000]

/**
 * Landing page after the payment provider redirects back. A booking is shown as paid ONLY
 * when the server has verified the transaction — the redirect proves nothing.
 */
export default function BookingConfirmation() {
  useSeo({ title: 'Booking Confirmation', description: 'Your Premium Skin Aesthetics appointment status.' })
  const [params] = useSearchParams()
  const { reference, query } = returnedPayment(params)
  const { availablePayments } = useCatalog()
  const [provider, setProvider] = useState(null)
  const [state, setState] = useState(() =>
    reference ? { status: 'verifying', booking: null, error: null } : { status: 'error', booking: null, error: 'No payment reference was provided.' },
  )
  const [retry, setRetry] = useState({ busy: false, error: null })

  useEffect(() => {
    if (!reference) return
    let cancelled = false
    let timer
    const attempt = async (i) => {
      try {
        const { booking } = await api(`/bookings/verify?${query}`)
        if (cancelled) return
        if (booking.paymentStatus === 'pending' && i < POLL_DELAYS.length - 1) {
          setState({ status: 'verifying', booking, error: null })
          timer = setTimeout(() => attempt(i + 1), POLL_DELAYS[i + 1])
          return
        }
        setState({ status: 'done', booking, error: null })
      } catch (err) {
        if (!cancelled) setState({ status: 'error', booking: null, error: err.message })
      }
    }
    attempt(0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [reference, query])

  // The browser's Back button can restore this page with the retry button still busy.
  useEffect(() => {
    const onShow = (e) => e.persisted && setRetry({ busy: false, error: null })
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  // Starts with the provider used before; the customer can switch.
  const isAvailable = (id) => availablePayments.some((p) => p.id === id)
  const chosenProvider = provider ?? (isAvailable(state.booking?.paymentProvider) ? state.booking.paymentProvider : availablePayments[0]?.id)

  const payAgain = async () => {
    setRetry({ busy: true, error: null })
    try {
      const { booking, authorizationUrl } = await api('/bookings/pay', { method: 'POST', body: { reference, provider: chosenProvider } })
      if (authorizationUrl) {
        window.location.assign(authorizationUrl)
        return
      }
      setState({ status: 'done', booking, error: null }) // it had been paid after all
      setRetry({ busy: false, error: null })
    } catch (err) {
      setRetry({ busy: false, error: err.message })
    }
  }

  const b = state.booking
  const payment = state.status === 'done' ? b.paymentStatus : null
  const paid = payment === 'paid'
  const bookingCancelled = state.status === 'done' && b.status === 'cancelled'
  const unsuccessful = payment === 'failed' || payment === 'cancelled'

  let header
  if (state.status === 'verifying') header = { icon: Clock, eyebrow: 'Please wait', title: 'Confirming your payment…' }
  else if (state.status === 'error') header = { icon: XCircle, eyebrow: 'Booking status', title: 'We couldn’t load this booking.' }
  else if (bookingCancelled) header = { icon: XCircle, eyebrow: 'Booking status', title: 'This booking was cancelled.' }
  else if (paid) header = { icon: CalendarCheck2, eyebrow: 'Payment confirmed', title: b.status === 'requested' ? 'Your booking is paid.' : 'Your appointment is confirmed.' }
  else if (payment === 'cancelled') header = { icon: XCircle, eyebrow: 'Payment cancelled', title: 'Your payment wasn’t completed.' }
  else if (payment === 'failed') header = { icon: XCircle, eyebrow: 'Payment unsuccessful', title: 'Your payment didn’t go through.' }
  else if (payment === 'review') header = { icon: Clock, eyebrow: 'Payment received', title: 'We’re checking your payment.' }
  else header = { icon: Clock, eyebrow: 'Payment pending', title: 'We’re still waiting for confirmation.' }
  const Icon = header.icon
  const bad = state.status === 'error' || bookingCancelled || unsuccessful

  const help = (text) => (
    <Button href={whatsappUrl(`Hello Premium Skin, ${text} Booking: ${b.id}. Kindly assist.`)} variant="outline">
      Get Help on WhatsApp
    </Button>
  )

  return (
    <>
      <SlimHeader eyebrow={header.eyebrow} title={header.title}>
        <Icon className={`mt-6 size-10 ${bad ? 'text-danger' : paid ? 'text-mint-ink' : 'text-gold'}`} strokeWidth={1.25} aria-hidden="true" />
      </SlimHeader>
      <section className="bg-cream pb-24 pt-10 md:pb-32" aria-live="polite">
        <div className="container-luxe grid max-w-5xl gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            {state.status === 'verifying' && <p className="text-lg text-stone">We are verifying your payment securely with the payment provider. This usually takes a few seconds.</p>}
            {state.status === 'error' && (
              <>
                <Notice tone="error">{state.error}</Notice>
                <div className="mt-6 flex flex-col gap-3">
                  {reference && (
                    <Button variant="dark" onClick={() => window.location.reload()}>
                      Check Again
                    </Button>
                  )}
                  <Button to="/book" variant="outline">
                    Book an Appointment
                  </Button>
                </div>
              </>
            )}
            {bookingCancelled && (
              <>
                <p className="text-lg leading-relaxed text-stone">
                  {paid || payment === 'review'
                    ? 'Your payment was received, but this booking had already been cancelled. Please contact us so we can help.'
                    : 'This booking is no longer active. You are welcome to make a new one.'}
                </p>
                <div className="mt-8 flex flex-col gap-3">
                  {paid || payment === 'review' ? (
                    help('I paid for a booking that was cancelled.')
                  ) : (
                    <Button to="/book" variant="dark">
                      Book Again
                    </Button>
                  )}
                </div>
              </>
            )}
            {paid && !bookingCancelled && (
              <>
                <p className="text-lg leading-relaxed text-stone">
                  Thank you, {b.firstName}. Your payment has been verified
                  {b.status === 'requested'
                    ? ' and your booking is saved. Our team will contact you on your phone number to confirm your exact appointment time.'
                    : ' and your appointment is booked.'}
                </p>
                <p className="mt-4 text-sm text-stone">Keep your booking reference for your visit.</p>
                <div className="mt-8 flex flex-col gap-3">
                  <Button to="/account" variant="dark">
                    View My Bookings
                  </Button>
                  <Button to="/treatments" variant="outline">
                    Explore Treatments
                  </Button>
                </div>
              </>
            )}
            {unsuccessful && !bookingCancelled && (
              <>
                <p className="text-lg leading-relaxed text-stone">Your booking has been kept but is not confirmed until it is paid. You can try again now.</p>
                {canPay(b) && availablePayments.length > 1 && (
                  <div className="mt-6">
                    <PaymentMethods payments={availablePayments} value={chosenProvider} onChange={setProvider} disabled={retry.busy} />
                  </div>
                )}
                {retry.error && (
                  <Notice tone="error" className="mt-6">
                    {retry.error}
                  </Notice>
                )}
                <div className="mt-8 flex flex-col gap-3">
                  {canPay(b) && (
                    <Button variant="dark" onClick={payAgain} disabled={retry.busy}>
                      {retry.busy ? 'Connecting securely…' : 'Try Payment Again'}
                    </Button>
                  )}
                  {help('I had trouble paying for my appointment.')}
                </div>
              </>
            )}
            {payment === 'review' && !bookingCancelled && (
              <>
                <Notice tone="warn">We received a payment that doesn’t fully match this booking. Our team will check it — please don’t pay again.</Notice>
                <div className="mt-6 flex flex-col gap-3">{help('my payment is being checked.')}</div>
              </>
            )}
            {payment === 'pending' && !bookingCancelled && (
              <>
                <Notice tone="warn">Your payment hasn’t been confirmed yet. If you completed payment it may take a few minutes — please check again shortly before paying twice.</Notice>
                <div className="mt-6 flex flex-col gap-3">
                  <Button variant="dark" onClick={() => window.location.reload()}>
                    Check Again
                  </Button>
                  {help('my payment is still pending.')}
                </div>
              </>
            )}
          </div>
          <div className="lg:col-span-3">{b ? <BookingDetails booking={b} /> : state.status === 'verifying' && <div className="skeleton h-80" />}</div>
        </div>
      </section>
    </>
  )
}
