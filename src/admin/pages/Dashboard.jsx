import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Banknote, Clock3, CreditCard, Package, PackageX, Plus, ShoppingBag, UserPlus, Users, Truck } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../components/ui/Card'
import StatCard from '../components/ui/StatCard'
import DateRangeFilter from '../components/ui/DateRangeFilter'
import DataTable from '../components/ui/DataTable'
import Button from '../components/ui/Button'
import ProductThumb from '../components/ui/ProductThumb'
import { OrderStatusBadge, PaymentStatusBadge, StockBadge } from '../components/ui/Badge'
import { Avatar, PageHeader } from '../components/ui/Controls'
import EmptyState from '../components/ui/EmptyState'
import { BarSeriesChart, Legend, RevenueChart } from '../components/charts/Charts'
import { CHART_COLORS } from '../config/constants'
import { useAdminData } from '../state/AdminDataContext'
import useRangeFilter from '../hooks/useRangeFilter'
import { bestSellers, dashboardKpis, recentActivity, salesSeries, stockStatus } from '../lib/selectors'
import { formatDate, formatNaira, formatNumber, timeAgo } from '../lib/format'

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-NG', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }).format(new Date()))
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const ACTIVITY_ICON = {
  customer: [UserPlus, 'bg-[#eceefb] text-[#3f43a6]'],
  order: [ShoppingBag, 'bg-champagne/60 text-gold-ink'],
  delivered: [Truck, 'bg-[#e6f3ee] text-[#0b6b55]'],
  payment_failed: [CreditCard, 'bg-[#f8e9e6] text-[#9a3a2e]'],
}

export default function Dashboard() {
  const { data, customersById } = useAdminData()
  const navigate = useNavigate()
  const [filter, setFilter, range] = useRangeFilter('dashboard')

  const kpis = useMemo(() => dashboardKpis(data, range), [data, range])
  const series = useMemo(() => salesSeries(data.orders, range), [data.orders, range])
  const top = useMemo(() => bestSellers(data.products, data.orders, range, 5), [data.products, data.orders, range])
  const activity = useMemo(() => recentActivity(data, 7), [data])
  const stockAlerts = useMemo(
    () =>
      data.products
        .filter((p) => p.status === 'active' && stockStatus(p) !== 'in_stock')
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 6),
    [data.products],
  )
  const recentOrders = data.orders.slice(0, 6)
  const maxTop = top[0]?.revenue ?? 1

  return (
    <>
      <PageHeader
        eyebrow={new Intl.DateTimeFormat('en-NG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' }).format(new Date())}
        title={`${greeting()}, ${data.settings.admin.name.split(' ')[0]}`}
        description={`Here’s how ${data.settings.storeName} is performing — ${range.label}.`}
        actions={
          <>
            <DateRangeFilter value={filter} onChange={setFilter} />
            <Button icon={Plus} to="/admin/products/new" className="hidden sm:inline-flex">
              Add product
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Total Revenue" value={formatNaira(kpis.revenue)} icon={Banknote} change={kpis.revenueChange} changeLabel="vs previous period" to="/admin/analytics" />
        <StatCard label="Total Orders" value={formatNumber(kpis.orders)} icon={ShoppingBag} change={kpis.ordersChange} changeLabel="vs previous period" to="/admin/orders" />
        <StatCard label="Total Products" value={formatNumber(kpis.totalProducts)} icon={Package} hint={`${kpis.activeProducts} active in store`} to="/admin/products" />
        <StatCard label="Total Customers" value={formatNumber(kpis.totalCustomers)} icon={Users} hint={`+${kpis.newCustomers} new in ${range.days === 1 ? 'today' : `${range.days} days`}`} to="/admin/customers" />
        <StatCard label="Pending Orders" value={formatNumber(kpis.pendingOrders)} icon={Clock3} tone="warning" hint={`${kpis.processingOrders} processing`} to="/admin/orders?status=pending" />
        <StatCard label="Low Stock Products" value={formatNumber(kpis.lowStock + kpis.outOfStock)} icon={AlertTriangle} tone="danger" hint={`${kpis.outOfStock} out of stock`} to="/admin/inventory?stock=attention" />
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue analytics"
            description={`Paid revenue, ${range.label}`}
            action={
              <Legend
                items={[
                  { label: 'Revenue', color: CHART_COLORS.primary },
                  { label: 'Previous period', color: CHART_COLORS.reference, dashed: true },
                ]}
              />
            }
          />
          <CardBody>
            <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2">
              <div>
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-stone">Revenue</p>
                <p className="font-serif text-2xl tabular-nums">{formatNaira(kpis.revenue)}</p>
              </div>
              <div>
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-stone">Avg. order value</p>
                <p className="font-serif text-2xl tabular-nums">{formatNaira(Math.round(kpis.aov))}</p>
              </div>
            </div>
            <RevenueChart data={series} height={280} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Sales performance" description={`Orders placed, ${range.label}`} />
          <CardBody>
            <p className="font-serif text-2xl tabular-nums">
              {formatNumber(kpis.orders)} <span className="font-sans text-[0.8rem] text-stone">orders</span>
            </p>
            <div className="mt-4">
              <BarSeriesChart data={series} dataKey="orders" label="Orders" color={CHART_COLORS.secondary} height={250} />
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Recent orders + best sellers */}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title="Recent orders"
            description="The latest orders across your store"
            action={
              <Button size="sm" variant="ghost" to="/admin/orders" iconRight={ArrowRight}>
                View all
              </Button>
            }
          />
          <div className="mt-4">
            <DataTable
              rows={recentOrders}
              pageSize={6}
              onRowClick={(o) => navigate(`/admin/orders/${o.id}`)}
              caption="Recent orders"
              columns={[
                {
                  key: 'id',
                  header: 'Order',
                  primary: true,
                  render: (o) => (
                    <div>
                      <p className="font-semibold">{o.id}</p>
                      <p className="text-[0.75rem] text-stone">{customersById[o.customerId]?.name}</p>
                    </div>
                  ),
                },
                { key: 'date', header: 'Date', render: (o) => <span className="text-stone">{timeAgo(o.createdAt)}</span> },
                { key: 'payment', header: 'Payment', render: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
                { key: 'status', header: 'Status', render: (o) => <OrderStatusBadge status={o.status} /> },
                { key: 'total', header: 'Total', align: 'right', primary: true, render: (o) => <span className="font-semibold tabular-nums">{formatNaira(o.total)}</span> },
              ]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Best-selling products"
            description={`By revenue, ${range.label}`}
            action={
              <Button size="sm" variant="ghost" to="/admin/analytics" iconRight={ArrowRight}>
                Details
              </Button>
            }
          />
          <CardBody>
            {top.length === 0 ? (
              <EmptyState icon={Package} title="No sales in this period" description="Try a longer date range." className="py-8" />
            ) : (
              <ol className="space-y-4">
                {top.map((r, i) => (
                  <li key={r.product.id}>
                    <Link to={`/admin/products/${r.product.id}/edit`} className="group flex items-center gap-3">
                      <span className="w-4 text-center font-serif text-sm text-stone">{i + 1}</span>
                      <ProductThumb product={r.product} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.84rem] font-semibold group-hover:text-gold-ink">{r.product.name}</p>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand">
                          <div className="h-full rounded-full bg-gold" style={{ width: `${(r.revenue / maxTop) * 100}%` }} />
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[0.84rem] font-semibold tabular-nums">{formatNaira(r.revenue)}</p>
                        <p className="text-[0.72rem] text-stone">{r.units} sold</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Stock alerts + activity */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Low-stock alerts"
            description="Active products that need restocking"
            action={
              <Button size="sm" variant="ghost" to="/admin/inventory?stock=attention" iconRight={ArrowRight}>
                Inventory
              </Button>
            }
          />
          <CardBody>
            {stockAlerts.length === 0 ? (
              <EmptyState icon={PackageX} title="All products are well stocked" className="py-8" />
            ) : (
              <ul className="divide-y divide-hairline">
                {stockAlerts.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <ProductThumb product={p} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84rem] font-semibold">{p.name}</p>
                      <p className="text-[0.74rem] text-stone">
                        {p.stock} left · threshold {p.lowStockThreshold}
                      </p>
                    </div>
                    <StockBadge status={stockStatus(p)} />
                    <Button size="sm" variant="secondary" to={`/admin/inventory?q=${encodeURIComponent(p.name)}`} className="hidden sm:inline-flex">
                      Restock
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Recent customer activity"
            description="Sign-ups, orders and deliveries"
            action={
              <Button size="sm" variant="ghost" to="/admin/customers" iconRight={ArrowRight}>
                Customers
              </Button>
            }
          />
          <CardBody>
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-px before:bg-hairline">
              {activity.map((a) => {
                const [Icon, cls] = ACTIVITY_ICON[a.type]
                return (
                  <li key={a.id} className="relative flex items-start gap-3">
                    <span className={`relative grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-white ${cls}`}>
                      <Icon className="size-3.5" strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1 pt-1">
                      <p className="text-[0.83rem] leading-snug">
                        <Link to={`/admin/customers/${a.customer.id}`} className="font-semibold hover:text-gold-ink">
                          {a.customer.name}
                        </Link>{' '}
                        <span className="text-stone">{a.text}</span>
                      </p>
                      <p className="mt-0.5 text-[0.72rem] text-stone" title={formatDate(a.at)}>
                        {timeAgo(a.at)}
                      </p>
                    </div>
                    <Avatar name={a.customer.name} size="sm" className="mt-0.5 hidden sm:grid" />
                  </li>
                )
              })}
            </ol>
          </CardBody>
        </Card>
      </div>
    </>
  )
}
