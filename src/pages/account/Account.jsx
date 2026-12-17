import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ChevronDown, LogOut } from 'lucide-react'
import useSeo from '../../hooks/useSeo'
import SlimHeader from '../../components/ui/SlimHeader'
import Button from '../../components/ui/Button'
import Field, { Notice } from '../../components/ui/Field'
import OrderDetails, { StatusPill } from '../../components/shop/OrderDetails'
import BookingDetails, { BookingPill } from '../../components/booking/BookingDetails'
import { useCustomerAuth } from '../../state/CustomerAuthContext'
import { api } from '../../lib/api'
import { formatNaira } from '../../lib/format'
import { canPay, formatBookingDate } from '../../lib/bookings'
import { normalisePhone } from '../../shared/validation'
import { RequireCustomer } from './shared'

const fmtDate = (iso) => new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }).format(new Date(iso))

function Orders() {
  const { accessToken } = useCustomerAuth()
  const [state, setState] = useState({ orders: null, error: null })
  const [open, setOpen] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    api('/account/orders', { token: accessToken, signal: ctrl.signal })
      .then(({ orders }) => setState({ orders, error: null }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ orders: null, error: err.unreachable ? 'Your orders are temporarily unavailable.' : err.message })
      })
    return () => ctrl.abort()
  }, [accessToken, attempt])

  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="font-serif text-3xl text-ink">
        Your orders
      </h2>
      <div className="mt-6" aria-live="polite">
        {state.error ? (
          <Notice tone="error">
            {state.error}{' '}
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-semibold underline underline-offset-4">
              Try again
            </button>
          </Notice>
        ) : !state.orders ? (
          <p className="text-stone">Loading your orders…</p>
        ) : state.orders.length === 0 ? (
          <div className="border border-line bg-white p-7">
            <p className="text-stone">You haven’t placed any orders yet.</p>
            <Button to="/shop" variant="dark" className="mt-6">
              Shop Skincare
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {state.orders.map((o) => {
              const expanded = open === o.reference
              return (
                <li key={o.reference}>
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : o.reference)}
                    aria-expanded={expanded}
                    className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-3 border border-line bg-white p-5 text-left transition-colors hover:border-turquoise"
                  >
                    <span>
                      <span className="block font-mono text-sm font-semibold text-ink">{o.reference}</span>
                      <span className="mt-1 block text-sm text-stone">
                        {fmtDate(o.createdAt)} · {formatNaira(o.total)}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <StatusPill status={o.status} />
                      <ChevronDown className={`size-4 text-stone transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </span>
                  </button>
                  {expanded && <OrderDetails order={o} />}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function Bookings() {
  const { accessToken } = useCustomerAuth()
  const [state, setState] = useState({ bookings: null, error: null })
  const [open, setOpen] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    api('/account/bookings', { token: accessToken, signal: ctrl.signal })
      .then(({ bookings }) => setState({ bookings, error: null }))
      .catch((err) => {
        if (err.name !== 'AbortError') setState({ bookings: null, error: err.unreachable ? 'Your appointments are temporarily unavailable.' : err.message })
      })
    return () => ctrl.abort()
  }, [accessToken, attempt])

  return (
    <section aria-labelledby="bookings-title">
      <h2 id="bookings-title" className="font-serif text-3xl text-ink">
        Your appointments
      </h2>
      <div className="mt-6" aria-live="polite">
        {state.error ? (
          <Notice tone="error">
            {state.error}{' '}
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-semibold underline underline-offset-4">
              Try again
            </button>
          </Notice>
        ) : !state.bookings ? (
          <p className="text-stone">Loading your appointments…</p>
        ) : state.bookings.length === 0 ? (
          <div className="border border-line bg-white p-7">
            <p className="text-stone">You haven’t booked any appointments yet.</p>
            <Button to="/book" variant="dark" className="mt-6">
              Book Appointment
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {state.bookings.map((b) => {
              const expanded = open === b.id
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : b.id)}
                    aria-expanded={expanded}
                    className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-3 border border-line bg-white p-5 text-left transition-colors hover:border-turquoise"
                  >
                    <span>
                      <span className="block font-semibold text-ink">{b.treatmentName}</span>
                      <span className="mt-1 block text-sm text-stone">
                        {formatBookingDate(b.date)} · {b.time ?? b.timeWindow}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <BookingPill booking={b} />
                      <ChevronDown className={`size-4 text-stone transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </span>
                  </button>
                  {expanded && (
                    <>
                      <BookingDetails booking={b} />
                      {canPay(b) && (
                        <Button to={`/book/confirmation?reference=${encodeURIComponent(b.paymentReference)}`} variant="dark" className="mt-4">
                          Check or Complete Payment
                        </Button>
                      )}
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function Profile() {
  const { user, profile, updateProfile } = useCustomerAuth()
  const [form, setForm] = useState({ fullName: profile?.full_name ?? '', phone: profile?.phone ?? '' })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({ status: 'idle', error: null })

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
    if (state.status !== 'idle') setState({ status: 'idle', error: null })
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    const phone = form.phone.trim() ? normalisePhone(form.phone) : ''
    if (form.fullName.trim().length < 2) errs.fullName = 'Please enter your full name.'
    if (phone === null) errs.phone = 'Please enter a valid phone number, e.g. 0803 123 4567.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setState({ status: 'saving', error: null })
    try {
      await updateProfile({ fullName: form.fullName, phone })
      setForm((f) => ({ ...f, phone }))
      setState({ status: 'saved', error: null })
    } catch (err) {
      setState({ status: 'error', error: err.message })
    }
  }

  return (
    <section aria-labelledby="details-title">
      <h2 id="details-title" className="font-serif text-3xl text-ink">
        Your details
      </h2>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-5 border border-line bg-white p-6 md:p-8">
        {state.status === 'error' && <Notice tone="error">{state.error}</Notice>}
        {state.status === 'saved' && <Notice tone="success">Your details have been saved.</Notice>}
        <Field label="Full name" autoComplete="name" maxLength={120} value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
        <Field label="Email address" type="email" value={user.email} readOnly />
        <Field label="Phone number" type="tel" autoComplete="tel" optional value={form.phone} onChange={set('phone')} error={errors.phone} />
        <Button type="submit" variant="dark" disabled={state.status === 'saving'}>
          {state.status === 'saving' ? 'Saving…' : 'Save Details'}
        </Button>
      </form>
    </section>
  )
}

function Dashboard() {
  const { firstName, profile, signOut } = useCustomerAuth()
  const { state } = useLocation()
  return (
    <>
      <SlimHeader eyebrow="My account" title={<>Hello, <em className="text-mint-ink">{firstName}.</em></>}>
        <button type="button" onClick={signOut} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-mint-ink underline-offset-4 hover:underline">
          <LogOut className="size-4" aria-hidden="true" /> Sign out
        </button>
      </SlimHeader>
      <div className="bg-cream pb-24 pt-10 md:pb-32">
        <div className="container-luxe">
          {state?.notice && (
            <Notice tone="success" className="mb-8">
              {state.notice}
            </Notice>
          )}
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-12 lg:col-span-7">
              <Bookings />
              <Orders />
            </div>
            {/* Mounted once the profile is known so the form starts with it. */}
            <div className="lg:col-span-5">{profile && <Profile />}</div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function Account() {
  useSeo({ title: 'My Account', description: 'View your orders and manage your Premium Skin Aesthetics account.' })
  return (
    <RequireCustomer>
      <Dashboard />
    </RequireCustomer>
  )
}
