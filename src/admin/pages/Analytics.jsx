import { useMemo, useState } from 'react'
import { Banknote, Boxes, Receipt, ShoppingBag, UserPlus } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../components/ui/Card'
import StatCard from '../components/ui/StatCard'
import DateRangeFilter from '../components/ui/DateRangeFilter'
import DataTable from '../components/ui/DataTable'
import ProductThumb from '../components/ui/ProductThumb'
import { OrderStatusBadge, StockBadge } from '../components/ui/Badge'
import { PageHeader } from '../components/ui/Controls'
import { BarSeriesChart, GrowthLineChart, Legend, RankedBarChart, RevenueChart } from '../components/charts/Charts'
import { CHART_COLORS, ORDER_STATUSES } from '../config/constants'
import { useAdminData } from '../state/AdminDataContext'
import useRangeFilter from '../hooks/useRangeFilter'
import { bucketFor } from '../lib/dates'
import { customerGrowth, dashboardKpis, orderStatusBreakdown, productSales, revenueByCategory, salesSeries, stockStatus } from '../lib/selectors'
import { formatNaira, formatNumber, formatPercent } from '../lib/format'

const GRANULARITY = [
  ['auto', 'Auto'],
  ['day', 'Daily'],
  ['week', 'Weekly'],
  ['month', 'Monthly'],
]

export default function Analytics() {
  const { data } = useAdminData()
  const [filter, setFilter, range] = useRangeFilter('analytics', { preset: '90d' })
  const [granularity, setGranularity] = useState('auto')
  const bucket = granularity === 'auto' ? bucketFor(range.days) : range.days <= 1 && granularity === 'day' ? 'hour' : granularity

  const kpis = useMemo(() => dashboardKpis(data, range), [data, range])
  const series = useMemo(() => salesSeries(data.orders, range, bucket), [data.orders, range, bucket])
  const growth = useMemo(() => customerGrowth(data.customers, range, bucket), [data.customers, range, bucket])
  const categories = useMemo(() => revenueByCategory(data.products, data.categories, data.orders, range).filter((c) => c.revenue > 0), [data, range])
  const statuses = useMemo(() => orderStatusBreakdown(data.orders, range), [data.orders, range])
  const units = series.reduce((s, r) => s + r.units, 0)

  const performance = useMemo(() => {
    const sales = productSales(data.orders, range)
    const total = Object.values(sales).reduce((s, x) => s + x.revenue, 0) || 1
    return data.products.map((p) => ({ ...p, units: sales[p.id]?.units ?? 0, revenue: sales[p.id]?.revenue ?? 0, share: ((sales[p.id]?.revenue ?? 0) / total) * 100 }))
  }, [data.products, data.orders, range])
  const totalStatus = Object.values(statuses).reduce((a, b) => a + b, 0) || 1
  const completion = (statuses.delivered / totalStatus) * 100

  const bucketWord = { hour: 'hourly', day: 'daily', week: 'weekly', month: 'monthly' }[bucket]

  return (
    <>
      <PageHeader title="Analytics" description={`Sales, products and customer insights — ${range.label}.`} actions={<DateRangeFilter value={filter} onChange={setFilter} />} />

      {/* Sales summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Revenue" value={formatNaira(kpis.revenue)} icon={Banknote} change={kpis.revenueChange} changeLabel="vs prev." />
        <StatCard label="Orders" value={formatNumber(kpis.orders)} icon={ShoppingBag} change={kpis.ordersChange} changeLabel="vs prev." />
        <StatCard label="Avg. order value" value={formatNaira(Math.round(kpis.aov))} icon={Receipt} change={kpis.aovChange} changeLabel="vs prev." />
        <StatCard label="Units sold" value={formatNumber(units)} icon={Boxes} hint="paid orders" />
        <StatCard label="New customers" value={formatNumber(kpis.newCustomers)} icon={UserPlus} change={kpis.customersChange} changeLabel="vs prev." />
      </div>

      <Card className="mt-6">
        <CardHeader
          title={`${bucketWord[0].toUpperCase()}${bucketWord.slice(1)} revenue`}
          description="Paid revenue compared with the previous period"
          action={
            <div className="flex flex-wrap items-center gap-3">
              <Legend
                items={[
                  { label: 'Revenue', color: CHART_COLORS.primary },
                  { label: 'Previous period', color: CHART_COLORS.reference, dashed: true },
                ]}
              />
              <div role="radiogroup" aria-label="Chart granularity" className="flex gap-0.5 rounded-lg bg-sand p-0.5">
                {GRANULARITY.map(([k, label]) => (
                  <button key={k} type="button" role="radio" aria-checked={granularity === k} onClick={() => setGranularity(k)} className={`h-7 rounded-md px-2.5 text-[0.74rem] font-semibold ${granularity === k ? 'bg-white text-ink shadow-sm' : 'text-stone hover:text-ink'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          }
        />
        <CardBody>
          <RevenueChart data={series} height={320} caption={`${bucketWord} revenue`} />
        </CardBody>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Order statistics" description={`Orders placed (${bucketWord})`} />
          <CardBody>
            <BarSeriesChart data={series} dataKey="orders" label="Orders" color={CHART_COLORS.secondary} height={240} />
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-hairline pt-5 sm:grid-cols-3">
              {Object.keys(ORDER_STATUSES).map((s) => (
                <div key={s} className="flex items-center justify-between gap-2">
                  <OrderStatusBadge status={s} />
                  <span className="text-[0.84rem] font-semibold tabular-nums">{statuses[s]}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.75rem] font-semibold text-stone">Completion</span>
                <span className="text-[0.84rem] font-semibold tabular-nums">{formatPercent(completion)}</span>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Customer growth" description="Total registered customers over time" />
          <CardBody>
            <GrowthLineChart data={growth} dataKey="totalCustomers" label="Total customers" extraKey="newCustomers" extraLabel="New in period" height={240} />
            <p className="mt-5 border-t border-hairline pt-4 text-[0.82rem] text-stone">
              <strong className="text-ink">{formatNumber(kpis.newCustomers)}</strong> new customers joined — {formatNumber(kpis.totalCustomers)} in total.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader title="Revenue by category" description={range.label} />
          <CardBody>{categories.length ? <RankedBarChart data={categories} dataKey="revenue" caption="Revenue by category" /> : <p className="py-10 text-center text-stone">No sales in this period.</p>}</CardBody>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Product performance" description="Best-selling products by revenue" />
          <div className="mt-4">
            <DataTable
              rows={performance}
              pageSize={8}
              caption="Product performance"
              initialSort={{ key: 'revenue', dir: 'desc' }}
              columns={[
                {
                  key: 'name',
                  header: 'Product',
                  primary: true,
                  sortValue: (p) => p.name,
                  render: (p) => (
                    <div className="flex items-center gap-3">
                      <ProductThumb product={p} size="sm" />
                      <span className="truncate font-semibold">{p.name}</span>
                    </div>
                  ),
                },
                { key: 'units', header: 'Units', align: 'right', sortValue: (p) => p.units, render: (p) => p.units },
                { key: 'revenue', header: 'Revenue', align: 'right', primary: true, sortValue: (p) => p.revenue, render: (p) => <span className="font-semibold">{formatNaira(p.revenue)}</span> },
                {
                  key: 'share',
                  header: 'Share',
                  sortValue: (p) => p.share,
                  render: (p) => (
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-sand" aria-hidden="true">
                        <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.min(100, p.share * 4)}%` }} />
                      </span>
                      <span className="text-[0.78rem] tabular-nums text-stone">{formatPercent(p.share)}</span>
                    </div>
                  ),
                },
                { key: 'stock', header: 'Stock', sortValue: (p) => p.stock, render: (p) => <StockBadge status={stockStatus(p)} /> },
              ]}
            />
          </div>
        </Card>
      </div>
    </>
  )
}
