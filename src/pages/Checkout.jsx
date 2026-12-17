import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Lock, ShoppingBag } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import SlimHeader from '../components/ui/SlimHeader'
import Button from '../components/ui/Button'
import Field, { Notice } from '../components/ui/Field'
import PaymentMethods from '../components/shop/PaymentMethods'
import ProductVisual from '../components/shop/ProductVisual'
import { CartTotals } from '../components/cart/CartParts'
import { WhatsAppIcon } from '../components/ui/BrandIcons'
import { useCart } from '../state/CartContext'
import { useCatalog } from '../state/CatalogContext'
import { useCustomerAuth } from '../state/CustomerAuthContext'
import { api } from '../lib/api'
import { formatNaira } from '../lib/format'
import { whatsappUrl } from '../lib/whatsapp'
import { NIGERIAN_STATES } from '../shared/commerce'
import { validateCustomer, validateDelivery } from '../shared/validation'

const STEPS = ['Your details', 'Delivery', 'Review', 'Payment']
const STORAGE_KEY = 'psa-checkout-v1'
const EMPTY = { customer: { fullName: '', email: '', phone: '' }, delivery: { state: '', city: '', address: '', instructions: '' } }

function loadForm() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    return saved ? { customer: { ...EMPTY.customer, ...saved.customer }, delivery: { ...EMPTY.delivery, ...saved.delivery } } : EMPTY
  } catch {
    return EMPTY
  }
}

function Stepper({ step, onJump }) {
  return (
    <ol className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar" aria-label="Checkout progress">
      {STEPS.map((label, i) => {
        const n = i + 1
        const done = n < step
        const current = n === step
        return (
          <li key={label} className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={!done}
              onClick={() => onJump(n)}
              aria-current={current ? 'step' : undefined}
              className={`flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm transition-colors ${
                current ? 'bg-ink text-white' : done ? 'text-ink hover:bg-mist' : 'text-stone'
              }`}
            >
              <span
                className={`grid size-7 place-items-center rounded-full text-xs font-bold ${
                  current ? 'bg-gold text-white' : done ? 'bg-turquoise text-ink' : 'border border-line bg-white'
                }`}
              >
                {done ? <Check className="size-3.5" aria-hidden="true" /> : n}
              </span>
              <span className={current ? '' : 'hidden sm:inline'}>{label}</span>
              {done && <span className="sr-only">(completed)</span>}
            </button>
            {n < STEPS.length && <span aria-hidden="true" className="h-px w-5 bg-line md:w-8" />}
          </li>
        )
      })}
    </ol>
  )
}

function whatsappOrderMessage(lines, form, totals) {
  const items = lines.map((l) => `• ${l.product.name} × ${l.qty} — ${formatNaira(l.lineTotal)}`).join('\n')
  return [
    'Hello Premium Skin, I would like to place an order:',
    items,
    `Subtotal: ${formatNaira(totals.subtotal)}`,
    totals.delivery != null && `Delivery (${form.delivery.state}): ${formatNaira(totals.delivery)}`,
    totals.total != null && `Total: ${formatNaira(totals.total)}`,
    '',
    `Name: ${form.customer.fullName}`,
    `Phone: ${form.customer.phone}`,
    `Email: ${form.customer.email}`,
    `Delivery address: ${form.delivery.address}, ${form.delivery.city}, ${form.delivery.state}`,
    form.delivery.instructions && `Instructions: ${form.delivery.instructions}`,
  ]
    .filter((l) => l !== false && l != null)
    .join('\n')
}

export default function Checkout() {
  useSeo({ title: 'Secure Checkout', description: 'Complete your Premium Skin Aesthetics order.' })
  const { lines, loading, totals } = useCart()
  const { availablePayments, apiAvailable } = useCatalog()
  const { accessToken, user, profile } = useCustomerAuth()
  const [form, setForm] = useState(loadForm)
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState({})
  const [provider, setProvider] = useState(null)
  const [submit, setSubmit] = useState({ status: 'idle', error: null })
  const headingRef = useRef(null)
  const firstRender = useRef(true)

  // Signed-in customers start with their saved details; anything typed wins.
  useEffect(() => {
    if (!user || !profile) return
    setForm((f) => ({
      ...f,
      customer: {
        fullName: f.customer.fullName || profile.full_name || '',
        email: f.customer.email || user.email || '',
        phone: f.customer.phone || profile.phone || '',
      },
    }))
  }, [user, profile])

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form))
  }, [form])

  // Move focus to the new step for keyboard and screen-reader users.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
    headingRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [step])

  const chosenProvider = provider ?? availablePayments[0]?.id ?? null
  const t = totals(form.delivery.state)

  const set = (section, key) => (e) => {
    const value = e.target.value
    setForm((f) => ({ ...f, [section]: { ...f[section], [key]: value } }))
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
  }

  const next = (e) => {
    e.preventDefault()
    const errs = step === 1 ? validateCustomer(form.customer) : step === 2 ? validateDelivery(form.delivery, NIGERIAN_STATES) : {}
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setStep((s) => s + 1)
  }

  const pay = async () => {
    setSubmit({ status: 'loading', error: null })
    try {
      const { authorizationUrl } = await api('/orders', {
        method: 'POST',
        token: accessToken, // links the order to the signed-in account
        body: {
          provider: chosenProvider,
          customer: form.customer,
          delivery: form.delivery,
          items: lines.map((l) => ({ id: l.id, qty: l.qty })),
        },
      })
      // Hand over to the payment provider's secure page.
      window.location.assign(authorizationUrl)
    } catch (err) {
      if (err.fields) {
        setErrors(err.fields)
        setStep(err.fields.fullName || err.fields.email || err.fields.phone ? 1 : 2)
      }
      setSubmit({ status: 'error', error: err })
    }
  }

  if (!loading && lines.length === 0) {
    return (
      <>
        <SlimHeader eyebrow="Checkout" title="Your cart is empty." />
        <section className="bg-cream py-16">
          <div className="container-luxe max-w-xl text-center">
            <ShoppingBag className="mx-auto size-8 text-mint-ink" strokeWidth={1.25} />
            <p className="mt-4 text-stone">Add a product to your cart to check out.</p>
            <Button to="/shop" variant="dark" className="mt-8">
              Shop Skincare
            </Button>
          </div>
        </section>
      </>
    )
  }

  const paymentsOffline = !apiAvailable || availablePayments.length === 0

  return (
    <>
      <SlimHeader eyebrow="Secure Checkout" title="Checkout">
        <div className="mt-8">
          <Stepper step={step} onJump={setStep} />
        </div>
      </SlimHeader>

      <section className="bg-cream pb-24 pt-10 md:pb-32">
        <div className="container-luxe grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-28 font-serif text-3xl text-ink outline-none">
              <span className="mr-3 font-sans text-sm font-semibold tracking-[0.2em] text-gold-ink">0{step}</span>
              {STEPS[step - 1]}
            </h2>

            {step === 1 && (
              <form onSubmit={next} noValidate className="mt-8 grid gap-6">
                <Field label="Full name" autoComplete="name" value={form.customer.fullName} onChange={set('customer', 'fullName')} error={errors.fullName} required />
                <Field
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={form.customer.email}
                  onChange={set('customer', 'email')}
                  error={errors.email}
                  hint="Your order confirmation and receipt will be sent here."
                  required
                />
                <Field
                  label="Phone number"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="0803 123 4567"
                  value={form.customer.phone}
                  onChange={set('customer', 'phone')}
                  error={errors.phone}
                  hint="We’ll call this number to coordinate delivery."
                  required
                />
                <Button type="submit" variant="dark" className="mt-2 w-full sm:w-auto sm:justify-self-start">
                  Continue to Delivery
                </Button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={next} noValidate className="mt-8 grid gap-6 sm:grid-cols-2">
                <Field as="select" label="State" autoComplete="address-level1" value={form.delivery.state} onChange={set('delivery', 'state')} error={errors.state} required>
                  <option value="">Select your state</option>
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Field>
                <Field label="City / town" autoComplete="address-level2" value={form.delivery.city} onChange={set('delivery', 'city')} error={errors.city} required />
                <Field
                  as="textarea"
                  rows={3}
                  label="Full delivery address"
                  autoComplete="street-address"
                  placeholder="House number, street, area, nearest landmark"
                  value={form.delivery.address}
                  onChange={set('delivery', 'address')}
                  error={errors.address}
                  className="sm:col-span-2"
                  required
                />
                <Field
                  as="textarea"
                  rows={2}
                  label="Delivery instructions"
                  optional
                  placeholder="e.g. Call on arrival, gate code"
                  value={form.delivery.instructions}
                  onChange={set('delivery', 'instructions')}
                  error={errors.instructions}
                  className="sm:col-span-2"
                />
                <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button type="submit" variant="dark">
                    Review Order
                  </Button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div className="mt-8">
                <ul className="divide-y divide-line border-y border-line">
                  {lines.map((l) => (
                    <li key={l.id} className="flex items-center gap-4 py-4">
                      <div className="h-20 w-16 shrink-0 overflow-hidden bg-mist">
                        <ProductVisual product={l.product} sizes="64px" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-lg leading-snug text-ink">{l.product.name}</p>
                        <p className="text-sm text-stone">
                          {formatNaira(l.price)} × {l.qty}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums">{formatNaira(l.lineTotal)}</p>
                    </li>
                  ))}
                </ul>
                <Link to="/cart" className="mt-3 inline-block text-sm text-mint-ink underline underline-offset-4">
                  Edit cart
                </Link>

                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  <div className="border border-line bg-white p-5">
                    <div className="flex justify-between">
                      <h3 className="field-label">Contact</h3>
                      <button type="button" onClick={() => setStep(1)} className="text-sm text-mint-ink underline underline-offset-4">
                        Edit
                      </button>
                    </div>
                    <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">
                      {form.customer.fullName}
                      <br />
                      {form.customer.email}
                      <br />
                      {form.customer.phone}
                    </p>
                  </div>
                  <div className="border border-line bg-white p-5">
                    <div className="flex justify-between">
                      <h3 className="field-label">Deliver to</h3>
                      <button type="button" onClick={() => setStep(2)} className="text-sm text-mint-ink underline underline-offset-4">
                        Edit
                      </button>
                    </div>
                    <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">
                      {form.delivery.address}
                      <br />
                      {form.delivery.city}, {form.delivery.state}
                    </p>
                    {form.delivery.instructions && <p className="mt-2 text-sm italic text-stone">“{form.delivery.instructions}”</p>}
                  </div>
                </div>

                <CartTotals state={form.delivery.state} className="mt-8 border border-line bg-white p-5" />

                <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button variant="dark" onClick={() => setStep(4)}>
                    Continue to Payment
                  </Button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="mt-8">
                {paymentsOffline ? (
                  <>
                    <Notice tone="warn" title="Online payment is not active yet">
                      Card and bank payments will be enabled once the payment account is connected. Your order has{' '}
                      <strong>not</strong> been placed and you have not been charged. You can send this order to our team on
                      WhatsApp and we’ll confirm availability and payment details with you.
                    </Notice>
                    <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
                      <Button variant="outline" onClick={() => setStep(3)}>
                        Back
                      </Button>
                      <Button href={whatsappUrl(whatsappOrderMessage(lines, form, t))} variant="dark">
                        <WhatsAppIcon className="size-4" /> Send Order on WhatsApp
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <PaymentMethods payments={availablePayments} value={chosenProvider} onChange={setProvider} disabled={submit.status === 'loading'} />

                    {submit.status === 'error' && (
                      <Notice tone="error" title="We couldn’t start your payment" className="mt-6">
                        {submit.error.code === 'PAYMENT_NOT_CONFIGURED'
                          ? 'Online payment is temporarily unavailable. You have not been charged.'
                          : submit.error.message}{' '}
                        {submit.error.status === 409 && (
                          <Link to="/cart" className="font-semibold underline underline-offset-4">
                            Review your cart
                          </Link>
                        )}
                      </Notice>
                    )}

                    <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
                      <Button variant="outline" onClick={() => setStep(3)} disabled={submit.status === 'loading'}>
                        Back
                      </Button>
                      <Button variant="dark" onClick={pay} disabled={submit.status === 'loading' || !chosenProvider} className="sm:min-w-72">
                        <Lock className="size-4" aria-hidden="true" />
                        {submit.status === 'loading' ? 'Connecting securely…' : `Pay ${t.total != null ? formatNaira(t.total) : ''} Securely`}
                      </Button>
                    </div>
                    <p className="mt-5 flex items-start gap-2 text-sm text-stone">
                      <Lock className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden="true" />
                      You’ll be redirected to complete payment. Your card details are handled by the payment provider and
                      never touch our servers. Your order is confirmed only after the payment is verified.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-5" aria-label="Order summary">
            <div className="border border-line bg-white p-6 md:p-8 lg:sticky lg:top-28">
              <h2 className="font-serif text-2xl text-ink">Order summary</h2>
              <ul className="mt-5 space-y-3 text-[0.95rem]">
                {lines.map((l) => (
                  <li key={l.id} className="flex justify-between gap-4">
                    <span className="text-stone">
                      {l.product.name} <span className="whitespace-nowrap">× {l.qty}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-ink">{formatNaira(l.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <CartTotals state={form.delivery.state} className="mt-6 border-t border-line pt-6" />
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
