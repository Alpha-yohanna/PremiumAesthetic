import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarCheck2, Lock } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import SlimHeader from '../components/ui/SlimHeader'
import Button from '../components/ui/Button'
import Field, { Notice } from '../components/ui/Field'
import PaymentMethods from '../components/shop/PaymentMethods'
import ConsultationNote from '../components/ui/ConsultationNote'
import { WhatsAppIcon } from '../components/ui/BrandIcons'
import { CATEGORIES, onlinePrice, SERVICES, SERVICE_BY_ID, serviceTitle } from '../data/services'
import { BOOKING, dateRange } from '../shared/booking'
import { validateCustomer } from '../shared/validation'
import { useCatalog } from '../state/CatalogContext'
import { useCustomerAuth } from '../state/CustomerAuthContext'
import { formatNaira, priceParts } from '../lib/format'
import { formatBookingDate as fmtDate } from '../lib/bookings'
import { api } from '../lib/api'
import { whatsappUrl } from '../lib/whatsapp'

// Treatments grouped by primary category for the <select>.
const GROUPS = CATEGORIES.filter((c) => c.id !== 'featured')
  .map((c) => ({
    ...c,
    services: SERVICES.filter((s) => (s.categories.find((x) => x !== 'featured') ?? s.categories[0]) === c.id),
  }))
  .filter((g) => g.services.length)

export default function Book() {
  useSeo({ title: 'Book an Appointment', description: 'Request an appointment for a skincare or aesthetic treatment at Premium Skin Aesthetics.' })
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { availablePayments } = useCatalog()
  const { accessToken, user, profile } = useCustomerAuth()
  const preselected = SERVICE_BY_ID[params.get('treatment')] ? params.get('treatment') : ''
  const [form, setForm] = useState({ treatmentId: preselected, date: '', time: '', timeWindow: '', fullName: '', email: '', phone: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [slots, setSlots] = useState({ status: 'idle', list: [] })
  const [submit, setSubmit] = useState({ status: 'idle', booking: null, error: null })
  const [reviewing, setReviewing] = useState(false)
  const [provider, setProvider] = useState(null)
  const range = useMemo(() => dateRange(), [])
  const service = SERVICE_BY_ID[form.treatmentId]
  // Fixed-price treatments are paid online; everything else is a request.
  const chosenProvider = provider ?? availablePayments[0]?.id ?? null
  const amountDue = chosenProvider && service ? onlinePrice(service) : null

  // Signed-in customers start with their saved details; anything typed wins.
  useEffect(() => {
    if (!user || !profile) return
    setForm((f) => ({ ...f, fullName: f.fullName || profile.full_name || '', email: f.email || user.email || '', phone: f.phone || profile.phone || '' }))
  }, [user, profile])

  // The browser's Back button can restore this page as it was left for the payment page.
  useEffect(() => {
    const onShow = (e) => e.persisted && setSubmit({ status: 'idle', booking: null, error: null })
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  // Real time slots — only when availability has been configured.
  useEffect(() => {
    if (!BOOKING.configured || !form.date) return
    const ctrl = new AbortController()
    api(`/bookings/availability?date=${form.date}`, { signal: ctrl.signal })
      .then((r) => setSlots({ status: 'ready', list: r.slots }))
      .catch((err) => err.name !== 'AbortError' && setSlots({ status: 'error', list: [] }))
    return () => ctrl.abort()
  }, [form.date])

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((f) => ({ ...f, [key]: value, ...(key === 'date' ? { time: '' } : {}) }))
    if (key === 'date' && BOOKING.configured) setSlots({ status: 'loading', list: [] })
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
  }

  const validate = () => {
    const errs = validateCustomer(form)
    if (!service) errs.treatmentId = 'Please choose a treatment.'
    if (!form.date || form.date < range.min || form.date > range.max) errs.date = 'Please choose a date within the next two months.'
    if (BOOKING.configured ? !form.time : !form.timeWindow) errs[BOOKING.configured ? 'time' : 'timeWindow'] = 'Please choose a time.'
    return errs
  }

  const whatsappMessage = () =>
    [
      `Hello Premium Skin, I would like to book an appointment.`,
      service && `Treatment: ${serviceTitle(service)}`,
      form.date && `Preferred date: ${fmtDate(form.date)}`,
      (form.time || form.timeWindow) && `Preferred time: ${form.time || form.timeWindow}`,
      form.fullName && `Name: ${form.fullName}`,
      form.phone && `Phone: ${form.phone}`,
      form.notes && `Notes: ${form.notes}`,
    ]
      .filter(Boolean)
      .join('\n')

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) {
      setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    if (amountDue != null) {
      setSubmit({ status: 'idle', booking: null, error: null })
      setReviewing(true)
      window.scrollTo({ top: 0 })
      return
    }
    await send()
  }

  const send = async () => {
    setSubmit({ status: 'loading', booking: null, error: null })
    try {
      const { booking, authorizationUrl } = await api('/bookings', { method: 'POST', body: amountDue != null ? { ...form, provider: chosenProvider } : form, token: accessToken })
      if (authorizationUrl) {
        // Hand over to the payment provider's secure page.
        window.location.assign(authorizationUrl)
        return
      }
      if (booking.paymentStatus !== 'not_required') {
        navigate(`/book/confirmation?reference=${encodeURIComponent(booking.paymentReference)}`)
        return
      }
      setSubmit({ status: 'done', booking, error: null })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (err.fields) {
        setErrors(err.fields)
        setReviewing(false)
      }
      setSubmit({ status: 'error', booking: null, error: err })
    }
  }

  if (submit.status === 'done') {
    const b = submit.booking
    return (
      <>
        <SlimHeader eyebrow="Request received" title={<>Thank you, <em className="text-mint-ink">{form.fullName.split(' ')[0]}.</em></>}>
          <CalendarCheck2 className="mt-6 size-10 text-mint-ink" strokeWidth={1.25} aria-hidden="true" />
        </SlimHeader>
        <section className="bg-cream pb-24 pt-10">
          <div className="container-luxe max-w-2xl">
            <p className="text-lg leading-relaxed text-stone">
              Your appointment request has been received. {BOOKING.configured ? 'We have reserved your chosen time and' : 'Our team will contact you to confirm an available time —'}{' '}
              we’ll be in touch on <strong className="text-ink">{form.phone}</strong>.
            </p>
            <dl className="mt-8 grid gap-4 border border-line bg-white p-6 text-[0.95rem] sm:grid-cols-2">
              <div>
                <dt className="field-label text-stone">Reference</dt>
                <dd className="mt-1 font-mono font-semibold">{b.id}</dd>
              </div>
              <div>
                <dt className="field-label text-stone">Status</dt>
                <dd className="mt-1">Awaiting confirmation</dd>
              </div>
              <div>
                <dt className="field-label text-stone">Treatment</dt>
                <dd className="mt-1">{b.treatmentName}</dd>
              </div>
              <div>
                <dt className="field-label text-stone">Preferred</dt>
                <dd className="mt-1">
                  {fmtDate(b.date)} · {b.time ?? b.timeWindow}
                </dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button to="/treatments" variant="outline">
                Explore Treatments
              </Button>
              <Button to="/shop" variant="dark">
                Shop Skincare
              </Button>
            </div>
          </div>
        </section>
      </>
    )
  }

  const apiDown = submit.status === 'error' && submit.error.unreachable

  if (reviewing && amountDue != null) {
    const busy = submit.status === 'loading'
    return (
      <>
        <SlimHeader eyebrow="Secure Checkout" title={<>Review your <em className="text-mint-ink">booking.</em></>} />
        <section className="bg-cream pb-24 pt-10 md:pb-32">
          <div className="container-luxe max-w-2xl">
            <dl className="grid gap-5 border border-line bg-white p-6 text-[0.95rem] sm:grid-cols-2 md:p-8">
              {[
                ['Treatment', serviceTitle(service)],
                ['Duration', service.duration],
                [BOOKING.configured ? 'Date & time' : 'Preferred', `${fmtDate(form.date)} · ${form.time || form.timeWindow}`],
                ['Name', form.fullName],
                ['Phone', form.phone],
                ['Email', form.email],
                form.notes.trim() && ['Notes', form.notes],
              ]
                .filter(Boolean)
                .map(([label, value]) => (
                  <div key={label} className={label === 'Notes' ? 'sm:col-span-2' : ''}>
                    <dt className="field-label text-stone">{label}</dt>
                    <dd className="mt-1 whitespace-pre-wrap break-words">{value}</dd>
                  </div>
                ))}
              <div className="flex items-baseline justify-between border-t border-line pt-4 font-semibold sm:col-span-2">
                <dt>Total to pay</dt>
                <dd className="font-serif text-2xl tabular-nums">{formatNaira(amountDue)}</dd>
              </div>
            </dl>
            <ConsultationNote className="mt-6 bg-white" />
            {!BOOKING.configured && <p className="mt-6 text-sm text-stone">After payment, our team will contact you to confirm your exact appointment time.</p>}

            <div className="mt-8">
              <PaymentMethods payments={availablePayments} value={chosenProvider} onChange={setProvider} disabled={busy} />
            </div>

            {submit.status === 'error' && (
              <Notice tone="error" title="We couldn’t start your payment" className="mt-6">
                {submit.error.message}
              </Notice>
            )}

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
              <Button variant="outline" onClick={() => setReviewing(false)} disabled={busy}>
                Edit Details
              </Button>
              <Button variant="dark" onClick={send} disabled={busy} className="sm:min-w-72">
                <Lock className="size-4" aria-hidden="true" />
                {busy ? 'Connecting securely…' : `Pay ${formatNaira(amountDue)} Securely`}
              </Button>
            </div>
            <p className="mt-5 flex items-start gap-2 text-sm text-stone">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden="true" />
              You’ll be redirected to complete payment. Your card details never touch our servers, and your booking counts as paid only after we verify the payment.
            </p>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <SlimHeader eyebrow="Appointments" title={<>Book an <em className="text-mint-ink">appointment.</em></>}>
        <p className="mt-5 max-w-xl text-lg text-stone">Choose your treatment and a preferred date — our team will confirm your appointment.</p>
      </SlimHeader>

      <section className="bg-cream pb-24 pt-10 md:pb-32">
        <div className="container-luxe grid gap-12 lg:grid-cols-12 lg:gap-16">
          <form onSubmit={onSubmit} noValidate className="grid content-start gap-7 lg:col-span-7">
            <fieldset className="grid gap-6">
              <legend className="font-serif text-2xl text-ink">1. Treatment</legend>
              <Field as="select" label="Treatment" value={form.treatmentId} onChange={set('treatmentId')} error={errors.treatmentId} required>
                <option value="">Select a treatment</option>
                {GROUPS.map((g) => (
                  <optgroup key={g.id} label={g.label}>
                    {g.services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {serviceTitle(s)} — {priceParts(s.price).text}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Field>
              {service && (
                <p className="-mt-3 text-sm text-stone">
                  {service.duration} · {priceParts(service.price).text}
                  {service.package && ` · ${service.package === 'Package' ? 'Package' : `Package: ${service.package}`}`}
                </p>
              )}
            </fieldset>

            <fieldset className="grid gap-6">
              <legend className="font-serif text-2xl text-ink">2. Date &amp; time</legend>
              <Field label="Preferred date" type="date" min={range.min} max={range.max} value={form.date} onChange={set('date')} error={errors.date} required />

              {BOOKING.configured ? (
                <div>
                  <p className="field-label" id="slot-label">
                    Available times
                  </p>
                  {!form.date ? (
                    <p className="mt-2 text-sm text-stone">Choose a date to see available times.</p>
                  ) : slots.status === 'loading' ? (
                    <p className="mt-2 text-sm text-stone">Loading available times…</p>
                  ) : slots.status === 'error' ? (
                    <Notice tone="error" className="mt-2">Available times could not be loaded. Please try again.</Notice>
                  ) : slots.list.filter((s) => s.available).length === 0 ? (
                    <p className="mt-2 text-sm text-stone">No times are available on this date. Please choose another day.</p>
                  ) : (
                    <div role="radiogroup" aria-labelledby="slot-label" className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {slots.list.map((s) => (
                        <label key={s.time} className={`grid h-12 place-items-center border text-sm ${!s.available ? 'cursor-not-allowed border-line text-stone/50 line-through' : form.time === s.time ? 'border-ink bg-ink text-white' : 'cursor-pointer border-line bg-white hover:border-turquoise'}`}>
                          <input type="radio" name="time" value={s.time} disabled={!s.available} checked={form.time === s.time} onChange={set('time')} className="sr-only" />
                          {s.time}
                        </label>
                      ))}
                    </div>
                  )}
                  {errors.time && <p className="mt-1.5 text-sm font-medium text-danger">{errors.time}</p>}
                </div>
              ) : (
                <div>
                  <p className="field-label" id="window-label">
                    Preferred time of day
                  </p>
                  <div role="radiogroup" aria-labelledby="window-label" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {BOOKING.requestWindows.map((w) => (
                      <label key={w} className={`grid h-12 cursor-pointer place-items-center border text-[0.95rem] transition-colors ${form.timeWindow === w ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-turquoise'}`}>
                        <input type="radio" name="timeWindow" value={w} checked={form.timeWindow === w} onChange={set('timeWindow')} className="sr-only" aria-invalid={errors.timeWindow ? 'true' : undefined} />
                        {w}
                      </label>
                    ))}
                  </div>
                  {errors.timeWindow && <p className="mt-1.5 text-sm font-medium text-danger">{errors.timeWindow}</p>}
                  <p className="mt-3 text-sm text-stone">This is a request — your exact appointment time will be confirmed by our team.</p>
                </div>
              )}
            </fieldset>

            <fieldset className="grid gap-6 sm:grid-cols-2">
              <legend className="mb-6 font-serif text-2xl text-ink">3. Your details</legend>
              <Field label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} className="sm:col-span-2" required />
              <Field label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" value={form.phone} onChange={set('phone')} error={errors.phone} required />
              <Field label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
              <Field as="textarea" rows={3} label="Anything we should know?" optional value={form.notes} onChange={set('notes')} error={errors.notes} className="sm:col-span-2" placeholder="Skin concerns, previous treatments, questions…" />
            </fieldset>

            {submit.status === 'error' && (
              <Notice tone="error" title={apiDown ? 'Online booking is temporarily unavailable' : 'We couldn’t submit your request'}>
                {apiDown ? 'Please send your request on WhatsApp instead — your details will be included.' : submit.error.message}
              </Notice>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="submit" variant="dark" disabled={submit.status === 'loading'}>
                {submit.status === 'loading' ? 'Sending…' : amountDue != null ? 'Continue to Checkout' : 'Request Appointment'}
              </Button>
              <Button href={whatsappUrl(whatsappMessage())} variant={apiDown ? 'primary' : 'outline'}>
                <WhatsAppIcon className="size-4" /> Book via WhatsApp
              </Button>
            </div>
          </form>

          <aside className="lg:col-span-5">
            <div className="space-y-6 lg:sticky lg:top-28">
              <ConsultationNote className="bg-white" />
              <div className="border border-line bg-white p-6">
                <h2 className="font-serif text-xl text-ink">What happens next?</h2>
                <ol className="mt-4 space-y-3 text-[0.95rem] text-stone">
                  <li>1. We review your request and check availability.</li>
                  <li>2. Our team contacts you to confirm your appointment.</li>
                  <li>3. You receive any preparation guidance before your visit.</li>
                </ol>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
