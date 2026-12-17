import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Mail, MapPin, Phone, ShoppingBag } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import DataTable from '../../components/ui/DataTable'
import EmptyState from '../../components/ui/EmptyState'
import ProductThumb from '../../components/ui/ProductThumb'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import { Avatar } from '../../components/ui/Controls'
import { useAdminData } from '../../state/AdminDataContext'
import { isRevenueOrder } from '../../lib/selectors'
import { formatDate, formatNaira, formatNairaCompact, timeAgo } from '../../lib/format'

export default function CustomerDetail() {
  const { id } = useParams()
  const { data, customersById, productsById } = useAdminData()
  const navigate = useNavigate()
  const customer = customersById[id]
  const orders = useMemo(() => data.orders.filter((o) => o.customerId === id), [data.orders, id])

  const summary = useMemo(() => {
    const paid = orders.filter(isRevenueOrder)
    const spent = paid.reduce((s, o) => s + o.total, 0)
    const fav = {}
    for (const o of paid) for (const l of o.items) fav[l.productId] = (fav[l.productId] ?? 0) + l.quantity
    const favourites = Object.entries(fav)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([pid, units]) => ({ product: productsById[pid], units }))
      .filter((f) => f.product)
    return { spent, aov: paid.length ? spent / paid.length : 0, favourites, last: orders[0]?.createdAt }
  }, [orders, productsById])

  if (!customer) {
    return (
      <Card>
        <EmptyState title="Customer not found" action={<Button to="/admin/customers">Back to customers</Button>} />
      </Card>
    )
  }

  return (
    <>
      <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-stone hover:text-ink">
        <ArrowLeft className="size-4" /> Customers
      </Link>

      <div className="mt-4 grid gap-6 xl:grid-cols-[22rem_1fr]">
        <div className="space-y-6">
          <Card className="p-6 text-center">
            <Avatar name={customer.name} size="lg" className="mx-auto" />
            <h1 className="mt-4 font-serif text-2xl">{customer.name}</h1>
            <p className="mt-1 text-[0.8rem] text-stone">{customer.guest ? 'Guest checkout · first order' : 'Customer since'} {formatDate(customer.createdAt)}</p>
            <div className="mt-5 grid grid-cols-3 divide-x divide-hairline rounded-xl border border-hairline py-3">
              <div>
                <p className="font-serif text-xl tabular-nums">{orders.length}</p>
                <p className="text-[0.7rem] text-stone">Orders</p>
              </div>
              <div>
                <p className="font-serif text-xl tabular-nums">{formatNairaCompact(summary.spent)}</p>
                <p className="text-[0.7rem] text-stone">Spent</p>
              </div>
              <div>
                <p className="font-serif text-xl tabular-nums">{formatNairaCompact(Math.round(summary.aov))}</p>
                <p className="text-[0.7rem] text-stone">Avg. order</p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Contact information" />
            <CardBody>
              <ul className="space-y-3 text-[0.84rem]">
                <li className="flex items-center gap-3">
                  <Mail className="size-4 shrink-0 text-stone" />
                  <a href={`mailto:${customer.email}`} className="truncate hover:text-gold-ink">
                    {customer.email}
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="size-4 shrink-0 text-stone" />
                  <a href={`tel:${customer.phone.replace(/\s/g, '')}`} className="hover:text-gold-ink">
                    {customer.phone || '—'}
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-stone" />
                  <span>
                    {customer.address ? (
                      <>
                        {customer.address}
                        <br />
                        {customer.city}, {customer.state}
                      </>
                    ) : (
                      'No delivery address yet'
                    )}
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <CalendarDays className="size-4 shrink-0 text-stone" />
                  <span>{summary.last ? `Last order ${timeAgo(summary.last)}` : 'No orders yet'}</span>
                </li>
              </ul>
            </CardBody>
          </Card>

          {summary.favourites.length > 0 && (
            <Card>
              <CardHeader title="Favourite products" />
              <CardBody>
                <ul className="space-y-3">
                  {summary.favourites.map(({ product, units }) => (
                    <li key={product.id} className="flex items-center gap-3">
                      <ProductThumb product={product} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-[0.83rem] font-semibold">{product.name}</span>
                      <span className="text-[0.75rem] text-stone">×{units}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
        </div>

        <Card className="h-fit overflow-hidden">
          <CardHeader title="Order history" description={`${orders.length} order${orders.length === 1 ? '' : 's'}`} />
          <div className="mt-4">
            <DataTable
              rows={orders}
              caption={`Orders for ${customer.name}`}
              initialSort={{ key: 'date', dir: 'desc' }}
              onRowClick={(o) => navigate(`/admin/orders/${o.id}`)}
              empty={<EmptyState icon={ShoppingBag} title="No orders yet" description="This customer has created an account but not placed an order." />}
              columns={[
                { key: 'id', header: 'Order', primary: true, sortValue: (o) => o.id, render: (o) => <span className="font-semibold">{o.id}</span> },
                { key: 'date', header: 'Date', sortValue: (o) => o.createdAt, render: (o) => <span className="whitespace-nowrap text-stone">{formatDate(o.createdAt)}</span> },
                {
                  key: 'items',
                  header: 'Products',
                  render: (o) => (
                    <span className="block max-w-[14rem] truncate text-stone">
                      {o.items.map((l) => l.name).join(', ')}
                    </span>
                  ),
                },
                { key: 'payment', header: 'Payment', render: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
                { key: 'status', header: 'Status', render: (o) => <OrderStatusBadge status={o.status} /> },
                { key: 'total', header: 'Total', align: 'right', primary: true, sortValue: (o) => o.total, render: (o) => <span className="font-semibold">{formatNaira(o.total)}</span> },
              ]}
            />
          </div>
        </Card>
      </div>
    </>
  )
}
