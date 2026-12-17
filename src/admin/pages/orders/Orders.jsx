import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, RefreshCcw, ShoppingBag } from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import DataTable from '../../components/ui/DataTable'
import EmptyState from '../../components/ui/EmptyState'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import { FilterTabs, PageHeader, SearchInput, Toolbar } from '../../components/ui/Controls'
import { Select } from '../../components/ui/Form'
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../config/constants'
import { useAdminData } from '../../state/AdminDataContext'
import { formatDate, formatNaira } from '../../lib/format'
import UpdateStatusModal from './UpdateStatusModal'

export default function Orders() {
  const { data, customersById } = useAdminData()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'all'
  const payment = params.get('payment') ?? 'all'
  const [updating, setUpdating] = useState(null)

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

  const counts = useMemo(() => {
    const c = { all: data.orders.length }
    for (const k of Object.keys(ORDER_STATUSES)) c[k] = 0
    for (const o of data.orders) c[o.status]++
    return c
  }, [data.orders])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return data.orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false
      if (payment !== 'all' && o.paymentStatus !== payment) return false
      if (!term) return true
      const c = customersById[o.customerId]
      return o.id.toLowerCase().includes(term) || c?.name.toLowerCase().includes(term) || c?.email.toLowerCase().includes(term) || o.items.some((l) => l.name.toLowerCase().includes(term))
    })
  }, [data.orders, q, status, payment, customersById])

  return (
    <>
      <PageHeader title="Orders" description="Track, fulfil and update every customer order." />

      <Card className="overflow-hidden">
        <Toolbar>
          <FilterTabs
            label="Fulfilment status"
            value={status}
            onChange={(v) => setParam('status', v)}
            options={[{ value: 'all', label: 'All', count: counts.all }, ...Object.entries(ORDER_STATUSES).map(([k, v]) => ({ value: k, label: v.label, count: counts[k] }))]}
          />
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <SearchInput value={q} onChange={(v) => setParam('q', v, '')} placeholder="Order ID, customer, email or product" className="lg:w-80" />
            <Select value={payment} onChange={(e) => setParam('payment', e.target.value)} aria-label="Filter by payment status" className="sm:w-44">
              <option value="all">All payments</option>
              {Object.entries(PAYMENT_STATUSES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>
        </Toolbar>

        <DataTable
          rows={rows}
          caption="Orders"
          initialSort={{ key: 'date', dir: 'desc' }}
          onRowClick={(o) => navigate(`/admin/orders/${o.id}`)}
          empty={<EmptyState icon={ShoppingBag} title="No orders found" description="Try a different search or status filter." action={<Button variant="secondary" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />}
          columns={[
            { key: 'id', header: 'Order ID', primary: true, sortValue: (o) => o.id, render: (o) => <span className="font-semibold">{o.id}</span> },
            {
              key: 'customer',
              header: 'Customer',
              sortValue: (o) => customersById[o.customerId]?.name,
              render: (o) => {
                const c = customersById[o.customerId]
                return (
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c?.name ?? 'Unknown'}</p>
                    <p className="truncate text-[0.74rem] text-stone">{c?.email}</p>
                  </div>
                )
              },
            },
            {
              key: 'products',
              header: 'Products',
              hideOnMobile: true,
              render: (o) => (
                <p className="max-w-[14rem] truncate text-stone">
                  {o.items[0].name}
                  {o.items.length > 1 && <span className="font-semibold text-ink"> +{o.items.length - 1} more</span>}
                </p>
              ),
            },
            { key: 'date', header: 'Order date', sortValue: (o) => o.createdAt, render: (o) => <span className="whitespace-nowrap text-stone">{formatDate(o.createdAt)}</span> },
            { key: 'total', header: 'Total', align: 'right', primary: true, sortValue: (o) => o.total, render: (o) => <span className="font-semibold">{formatNaira(o.total)}</span> },
            { key: 'payment', header: 'Payment', sortValue: (o) => o.paymentStatus, render: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
            { key: 'status', header: 'Fulfilment', sortValue: (o) => o.status, render: (o) => <OrderStatusBadge status={o.status} /> },
            {
              key: 'actions',
              header: <span className="sr-only">Actions</span>,
              align: 'right',
              render: (o) => (
                <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <Button size="icon-sm" variant="ghost" icon={Eye} to={`/admin/orders/${o.id}`} aria-label={`View ${o.id}`} />
                  <Button size="icon-sm" variant="ghost" icon={RefreshCcw} disabled={!ORDER_STATUSES[o.status].next.length} onClick={() => setUpdating(o)} aria-label={`Update status of ${o.id}`} />
                </div>
              ),
            },
          ]}
        />
      </Card>

      <UpdateStatusModal order={updating} onClose={() => setUpdating(null)} />
    </>
  )
}
