import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import EmptyState from '../components/ui/EmptyState'
import { BookingPaymentBadge, BookingStatusBadge } from '../components/ui/Badge'
import { FilterTabs, PageHeader, SearchInput, Toolbar } from '../components/ui/Controls'
import { Select } from '../components/ui/Form'
import { BOOKING_PAYMENT_STATUSES, BOOKING_STATUSES, UNPAID_BOOKING } from '../config/constants'
import { useAdminData } from '../state/AdminDataContext'
import { useToast } from '../state/ToastContext'
import { formatDate, formatNaira } from '../lib/format'

export default function Bookings() {
  const { data, actions } = useAdminData()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'all'
  const payment = params.get('payment') ?? 'all'
  const [saving, setSaving] = useState(null)

  const setParam = (k, v, def = 'all') =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (!v || v === def) n.delete(k)
        else n.set(k, v)
        return n
      },
      { replace: true },
    )

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return data.bookings.filter(
      (b) =>
        (status === 'all' || b.status === status) &&
        (payment === 'all' || b.paymentStatus === payment) &&
        (!term || [b.id, b.paymentReference, b.fullName, b.email, b.phone, b.treatmentName].some((v) => v?.toLowerCase().includes(term))),
    )
  }, [data.bookings, q, status, payment])

  const update = async (b, next) => {
    setSaving(b.id)
    try {
      await actions.updateBookingStatus(b.id, next)
      toast.success('Appointment updated', `${b.fullName} · ${BOOKING_STATUSES[next].label}`)
    } catch (err) {
      toast.error('Could not update the appointment', err.message)
    } finally {
      setSaving(null)
    }
  }

  return (
    <>
      <PageHeader title="Appointments" description="Treatment bookings and their payments." />
      <Card className="overflow-hidden">
        <Toolbar>
          <FilterTabs
            label="Booking status"
            value={status}
            onChange={(v) => setParam('status', v)}
            options={[
              { value: 'all', label: 'All', count: data.bookings.length },
              ...Object.entries(BOOKING_STATUSES).map(([k, v]) => ({ value: k, label: v.label, count: data.bookings.filter((b) => b.status === k).length })),
            ]}
          />
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <SearchInput value={q} onChange={(v) => setParam('q', v, '')} placeholder="Reference, customer or treatment" className="lg:w-72" />
            <Select value={payment} onChange={(e) => setParam('payment', e.target.value)} aria-label="Filter by payment status" className="sm:w-44">
              <option value="all">All payments</option>
              {Object.entries(BOOKING_PAYMENT_STATUSES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>
        </Toolbar>
        <DataTable
          rows={rows}
          caption="Appointments"
          initialSort={{ key: 'requested', dir: 'desc' }}
          empty={
            <EmptyState
              icon={CalendarDays}
              title="No appointments found"
              description="Try a different search or status filter."
              action={
                <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                  Clear filters
                </Button>
              }
            />
          }
          columns={[
            {
              key: 'customer',
              header: 'Customer',
              primary: true,
              sortValue: (b) => b.fullName,
              render: (b) => (
                <div className="min-w-0">
                  <p className="font-medium">{b.fullName}</p>
                  <p className="text-[0.74rem] text-stone">{b.phone}</p>
                  <p className="break-all text-[0.74rem] text-stone">{b.email}</p>
                </div>
              ),
            },
            {
              key: 'treatment',
              header: 'Treatment',
              sortValue: (b) => b.treatmentName,
              render: (b) => (
                <div className="max-w-[15rem]">
                  <p>{b.treatmentName}</p>
                  {b.notes && <p className="mt-0.5 whitespace-pre-wrap break-words text-[0.74rem] text-stone">{b.notes}</p>}
                </div>
              ),
            },
            {
              key: 'date',
              header: 'Appointment',
              sortValue: (b) => `${b.date} ${b.time ?? ''}`,
              render: (b) => (
                <span className="whitespace-nowrap">
                  {formatDate(`${b.date}T12:00:00Z`)}
                  <span className="block text-[0.74rem] text-stone">{b.time ?? b.timeWindow}</span>
                </span>
              ),
            },
            {
              key: 'reference',
              header: 'References',
              sortValue: (b) => b.id,
              render: (b) => (
                <span className="font-mono text-[0.74rem]">
                  {b.id}
                  {b.paymentReference && <span className="block text-stone">{b.paymentReference}</span>}
                </span>
              ),
            },
            { key: 'requested', header: 'Booked on', sortValue: (b) => b.createdAt, render: (b) => <span className="whitespace-nowrap text-stone">{formatDate(b.createdAt)}</span> },
            {
              key: 'amount',
              header: 'Amount',
              align: 'right',
              primary: true,
              sortValue: (b) => b.price,
              render: (b) => <span className="font-semibold">{b.price == null ? '—' : formatNaira(b.price)}</span>,
            },
            { key: 'payment', header: 'Payment', sortValue: (b) => b.paymentStatus, render: (b) => <BookingPaymentBadge status={b.paymentStatus} /> },
            { key: 'status', header: 'Booking', sortValue: (b) => b.status, render: (b) => <BookingStatusBadge status={b.status} /> },
            {
              key: 'update',
              header: <span className="sr-only">Update status</span>,
              align: 'right',
              render: (b) => (
                <Select value={b.status} disabled={saving === b.id} onChange={(e) => update(b, e.target.value)} aria-label={`Update status of ${b.id}`} className="w-36">
                  {Object.entries(BOOKING_STATUSES).map(([k, v]) => (
                    // The server refuses these too: an unpaid online booking can only be cancelled.
                    <option key={k} value={k} disabled={UNPAID_BOOKING.includes(b.paymentStatus) && !['requested', 'cancelled'].includes(k)}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              ),
            },
          ]}
        />
      </Card>
    </>
  )
}
