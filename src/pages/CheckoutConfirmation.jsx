import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import SlimHeader from '../components/ui/SlimHeader'
import Button from '../components/ui/Button'
import { Notice } from '../components/ui/Field'
import OrderDetails from '../components/shop/OrderDetails'
import { useCart } from '../state/CartContext'
import { api } from '../lib/api'
import { returnedPayment } from '../lib/payments'
import { whatsappUrl } from '../lib/whatsapp'

const POLL_DELAYS = [0, 3000, 5000, 8000, 12000]

/**
 * Landing page after the payment provider redirects back.
 * The order is shown as paid ONLY when the server has verified the
 * transaction with the provider — the redirect itself proves nothing.
 */
export default function CheckoutConfirmation() {
  useSeo({ title: 'Order Confirmation', description: 'Your Premium Skin Aesthetics order status.' })
  const [params] = useSearchParams()
  const { reference, query } = returnedPayment(params)
  const { clear } = useCart()
  const [state, setState] = useState(() =>
    reference ? { status: 'verifying', order: null, error: null } : { status: 'error', order: null, error: 'No order reference was provided.' },
  )

  useEffect(() => {
    if (!reference) return
    let cancelled = false
    let timer
    const attempt = async (i) => {
      try {
        const { order } = await api(`/orders/verify?${query}`)
        if (cancelled) return
        if (order.status === 'pending_payment' && i < POLL_DELAYS.length - 1) {
          setState({ status: 'verifying', order, error: null })
          timer = setTimeout(() => attempt(i + 1), POLL_DELAYS[i + 1])
          return
        }
        setState({ status: 'done', order, error: null })
      } catch (err) {
        if (!cancelled) setState({ status: 'error', order: null, error: err.message })
      }
    }
    attempt(0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [reference, query])

  const order = state.order
  const paid = order && !['pending_payment', 'payment_failed', 'cancelled'].includes(order.status)
  const review = order?.status === 'payment_failed' && order.paymentReview
  const failed = order?.status === 'payment_failed' && !review

  // Empty the cart only once payment is verified.
  useEffect(() => {
    if (paid) {
      clear()
      sessionStorage.removeItem('psa-checkout-v1')
    }
  }, [paid, clear])

  let header
  if (state.status === 'verifying') header = { icon: Clock, eyebrow: 'Please wait', title: 'Confirming your payment…' }
  else if (paid) header = { icon: CheckCircle2, eyebrow: 'Thank you', title: 'Your order is confirmed.' }
  else if (review) header = { icon: Clock, eyebrow: 'Payment received', title: 'We’re checking your payment.' }
  else if (failed && order.paymentStatus === 'cancelled') header = { icon: XCircle, eyebrow: 'Payment cancelled', title: 'Your payment wasn’t completed.' }
  else if (failed) header = { icon: XCircle, eyebrow: 'Payment unsuccessful', title: 'Your payment didn’t go through.' }
  else if (order) header = { icon: Clock, eyebrow: 'Payment pending', title: 'We’re still waiting for confirmation.' }
  else header = { icon: XCircle, eyebrow: 'Order status', title: 'We couldn’t load this order.' }
  const Icon = header.icon

  return (
    <>
      <SlimHeader eyebrow={header.eyebrow} title={header.title}>
        <Icon className={`mt-6 size-10 ${paid ? 'text-mint-ink' : failed || state.status === 'error' ? 'text-danger' : 'text-gold'}`} strokeWidth={1.25} aria-hidden="true" />
      </SlimHeader>
      <section className="bg-cream pb-24 pt-10 md:pb-32" aria-live="polite">
        <div className="container-luxe grid max-w-5xl gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            {state.status === 'verifying' && <p className="text-lg text-stone">We are verifying your payment securely with the payment provider. This usually takes a few seconds.</p>}
            {paid && (
              <>
                <p className="text-lg leading-relaxed text-stone">
                  Thank you{order.customer.firstName ? `, ${order.customer.firstName}` : ''}. Your payment has been verified and your order
                  is being prepared. We’ll contact you on your phone number to arrange delivery.
                </p>
                <p className="mt-4 text-sm text-stone">Keep your order reference to track your order.</p>
                <div className="mt-8 flex flex-col gap-3">
                  <Button to={`/track-order?reference=${order.reference}`} variant="outline">
                    Track This Order
                  </Button>
                  <Button to="/shop" variant="dark">
                    Continue Shopping
                  </Button>
                </div>
              </>
            )}
            {review && (
              <>
                <Notice tone="warn">We received a payment that doesn’t fully match this order. Our team will check it — please don’t pay again.</Notice>
                <Button href={whatsappUrl(`Hello Premium Skin, my payment for order ${order.reference} is being checked. Kindly assist.`)} variant="outline" className="mt-6">
                  Get Help on WhatsApp
                </Button>
              </>
            )}
            {failed && (
              <>
                <p className="text-lg leading-relaxed text-stone">
                  No money has been taken for this order. Your cart has been kept — you can try again or choose another payment method.
                </p>
                <div className="mt-8 flex flex-col gap-3">
                  <Button to="/checkout" variant="dark">
                    Try Payment Again
                  </Button>
                  <Button href={whatsappUrl(`Hello Premium Skin, I had trouble paying for order ${order.reference}. Kindly assist.`)} variant="outline">
                    Get Help on WhatsApp
                  </Button>
                </div>
              </>
            )}
            {order?.status === 'pending_payment' && state.status === 'done' && (
              <>
                <Notice tone="warn">
                  Your payment hasn’t been confirmed yet. If you completed payment, it may take a few minutes — refresh this page shortly. If
                  you closed the payment window, no money has been taken.
                </Notice>
                <div className="mt-6 flex flex-col gap-3">
                  <Button variant="dark" onClick={() => window.location.reload()}>
                    Check Again
                  </Button>
                  <Button to="/checkout" variant="outline">
                    Return to Checkout
                  </Button>
                </div>
              </>
            )}
            {state.status === 'error' && (
              <>
                <Notice tone="error">{state.error}</Notice>
                <Button to="/track-order" variant="outline" className="mt-6">
                  Track an Order
                </Button>
              </>
            )}
          </div>
          <div className="lg:col-span-3">{order ? <OrderDetails order={order} /> : state.status === 'verifying' && <div className="skeleton h-80" />}</div>
        </div>
      </section>
    </>
  )
}
