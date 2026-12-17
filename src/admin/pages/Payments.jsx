import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Banknote, CheckCircle2, Clock3, CreditCard, Download, RotateCcw, XCircle } from 'lucide-react'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import StatCard from '../components/ui/StatCard'
import DataTable from '../components/ui/DataTable'
import EmptyState from '../components/ui/EmptyState'
import { PaymentStatusBadge } from '../components/ui/Badge'
import { FilterTabs, PageHeader, SearchInput, Toolbar } from '../components/ui/Controls'
import { Select } from '../components/ui/Form'
import { PAYMENT_METHODS, PAYMENT_PROVIDERS, PAYMENT_STATUSES } from '../config/constants'
import { useAdminData } from '../state/AdminDataContext'
import { paymentSummary } from '../lib/selectors'
import { formatDateTime, formatNaira, formatNumber } from '../lib/format'

// Bookings can be made without an account, so their payments carry the name themselves.
const customerName = (p, customersById) => p.customerName ?? customersById[p.customerId]?.name

function exportCsv(rows, customersById) {
  const header = ['Reference', 'Order / booking', 'Customer', 'Amount (NGN)', 'Method', 'Provider', 'Status', 'Date']
  const lines = rows.map((p) => [p.reference, p.orderId ?? p.bookingId, customerName(p, customersById) ?? '', p.amount, p.method, PAYMENT_PROVIDERS[p.provider]?.label, PAYMENT_STATUSES[p.status].label, p.createdAt])
  const csv = [header, ...lines].map((r) => r.map((v) => `"${String(v ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `payments-${new Date().toISOString().slice(0, 10)}.csv` })
  a.click()
  URL.revokeObjectURL(url)
}

export default function Payments() {
  const { data, customersById } = useAdminData()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'all'
  const method = params.get('method') ?? 'all'
  const provider = params.get('provider') ?? 'all'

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

  const summary = useMemo(() => paymentSummary(data.payments), [data.payments])
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return data.payments.filter(
      (p) =>
        (status === 'all' || p.status === status) &&
        (method === 'all' || p.method === method) &&
        (provider === 'all' || p.provider === provider) &&
        (!term || p.reference.toLowerCase().includes(term) || (p.orderId ?? p.bookingId).toLowerCase().includes(term) || customerName(p, customersById)?.toLowerCase().includes(term)),
    )
  }, [data.payments, q, status, method, provider, customersById])

  return (
    <>
      <PageHeader
        title="Payments"
        description="Every transaction attempt across your payment gateways."
        actions={
          <Button variant="secondary" icon={Download} onClick={() => exportCsv(rows, customersById)} disabled={!rows.length}>
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total received" value={formatNaira(summary.received)} icon={Banknote} hint="successful payments" />
        <StatCard label="Successful" value={formatNumber(summary.success)} icon={CheckCircle2} tone="success" hint="transactions" />
        <StatCard label="Pending" value={formatNumber(summary.pending)} icon={Clock3} tone="warning" hint={formatNaira(summary.pendingAmount)} />
        <StatCard label="Failed" value={formatNumber(summary.failed)} icon={XCircle} tone="danger" hint="transactions" />
        <StatCard label="Refunded" value={formatNumber(summary.refunded)} icon={RotateCcw} hint={formatNaira(summary.refundedAmount)} />
      </div>

      <Card className="mt-6 overflow-hidden">
        <Toolbar>
          <FilterTabs
            label="Payment status"
            value={status}
            onChange={(v) => setParam('status', v)}
            options={[{ value: 'all', label: 'All', count: data.payments.length }, ...Object.entries(PAYMENT_STATUSES).map(([k, v]) => ({ value: k, label: v.label, count: summary[k] }))]}
          />
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <SearchInput value={q} onChange={(v) => setParam('q', v, '')} placeholder="Reference, order, booking or customer" className="lg:w-64" />
            <Select value={method} onChange={(e) => setParam('method', e.target.value)} aria-label="Filter by payment method" className="sm:w-40">
              <option value="all">All methods</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
            <Select value={provider} onChange={(e) => setParam('provider', e.target.value)} aria-label="Filter by gateway" className="sm:w-40">
              <option value="all">All gateways</option>
              {Object.entries(PAYMENT_PROVIDERS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>
        </Toolbar>
        <DataTable
          rows={rows}
          rowKey={(p) => p.reference}
          caption="Payment transactions"
          initialSort={{ key: 'date', dir: 'desc' }}
          empty={<EmptyState icon={CreditCard} title="No transactions found" description="Try a different filter." />}
          columns={[
            {
              key: 'reference',
              header: 'Reference',
              primary: true,
              sortValue: (p) => p.reference,
              render: (p) => (
                <span className="font-mono text-[0.76rem]">{p.reference}</span>
              ),
            },
            {
              key: 'order',
              header: 'Order / booking',
              sortValue: (p) => p.orderId ?? p.bookingId,
              render: (p) => (
                <Link to={p.orderId ? `/admin/orders/${p.orderId}` : `/admin/bookings?q=${p.bookingId}`} className="font-semibold hover:text-gold-ink">
                  {p.orderId ?? p.bookingId}
                </Link>
              ),
            },
            { key: 'customer', header: 'Customer', sortValue: (p) => customerName(p, customersById), render: (p) => customerName(p, customersById) ?? '—' },
            { key: 'amount', header: 'Amount', align: 'right', primary: true, sortValue: (p) => p.amount, render: (p) => <span className="font-semibold">{formatNaira(p.amount)}</span> },
            {
              key: 'method',
              header: 'Method',
              sortValue: (p) => p.method,
              render: (p) => (
                <span className="text-stone">
                  {p.method} · {PAYMENT_PROVIDERS[p.provider]?.label}
                </span>
              ),
            },
            { key: 'date', header: 'Date', sortValue: (p) => p.createdAt, render: (p) => <span className="whitespace-nowrap text-stone">{formatDateTime(p.createdAt)}</span> },
            {
              key: 'status',
              header: 'Status',
              sortValue: (p) => p.status,
              render: (p) => (
                <>
                  <PaymentStatusBadge status={p.status} />
                  {p.status === 'review' && p.note && <span className="mt-1 block max-w-[14rem] text-[0.74rem] text-stone">{p.note}</span>}
                </>
              ),
            },
          ]}
        />
      </Card>
    </>
  )
}
