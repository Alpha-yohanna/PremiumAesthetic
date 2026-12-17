import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useSeo from '../hooks/useSeo'
import SlimHeader from '../components/ui/SlimHeader'
import Button from '../components/ui/Button'
import Field, { Notice } from '../components/ui/Field'
import OrderDetails from '../components/shop/OrderDetails'
import { api } from '../lib/api'
import { EMAIL_RE } from '../shared/validation'

export default function TrackOrder() {
  useSeo({ title: 'Track Your Order', description: 'Check the status of your Premium Skin Aesthetics order.' })
  const [params] = useSearchParams()
  const [form, setForm] = useState({ reference: params.get('reference') ?? '', email: '' })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({ status: 'idle', order: null, error: null })

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!/^PSA-[A-Z0-9]+-[A-F0-9]+$/i.test(form.reference.trim())) errs.reference = 'Please enter your order reference, e.g. PSA-M3X…'
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Please enter the email used for the order.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setState({ status: 'loading', order: null, error: null })
    try {
      const { order } = await api(`/orders/track?reference=${encodeURIComponent(form.reference.trim())}&email=${encodeURIComponent(form.email.trim())}`)
      setState({ status: 'done', order, error: null })
    } catch (err) {
      setState({ status: 'error', order: null, error: err.unreachable && err.status !== 404 ? 'Order tracking is temporarily unavailable.' : err.message })
    }
  }

  return (
    <>
      <SlimHeader eyebrow="Orders" title={<>Track your <em className="text-mint-ink">order.</em></>} />
      <section className="bg-cream pb-24 pt-10 md:pb-32">
        <div className="container-luxe grid max-w-5xl gap-10 lg:grid-cols-5">
          <form onSubmit={onSubmit} noValidate className="grid content-start gap-6 lg:col-span-2">
            <p className="text-stone">Enter the reference from your order confirmation and the email address you used at checkout.</p>
            <Field label="Order reference" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} error={errors.reference} autoCapitalize="characters" />
            <Field label="Email address" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
            <Button type="submit" variant="dark" disabled={state.status === 'loading'}>
              {state.status === 'loading' ? 'Checking…' : 'Track Order'}
            </Button>
          </form>
          <div className="lg:col-span-3" aria-live="polite">
            {state.status === 'error' && <Notice tone="error">{state.error}</Notice>}
            {state.order && <OrderDetails order={state.order} />}
          </div>
        </div>
      </section>
    </>
  )
}
