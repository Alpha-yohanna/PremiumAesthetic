import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CreditCard, Mail, MapPin, MessageSquarePlus, Phone, Printer, RefreshCcw, User } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import ProductThumb from '../../components/ui/ProductThumb'
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge'
import { Avatar, DetailList } from '../../components/ui/Controls'
import { FormField, Textarea } from '../../components/ui/Form'
import { ORDER_STATUSES, PAYMENT_PROVIDERS } from '../../config/constants'
import { useAdminData } from '../../state/AdminDataContext'
import { useToast } from '../../state/ToastContext'
import { ValidationError } from '../../services/adminRepository'
import { customerStats } from '../../lib/selectors'
import { formatDateTime, formatNaira } from '../../lib/format'
import UpdateStatusModal from './UpdateStatusModal'

const FLOW = ['pending', 'processing', 'shipped', 'delivered']

export default function OrderDetail() {
  const { id } = useParams()
  const { data, customersById, productsById, actions } = useAdminData()
  const toast = useToast()
  const order = data.orders.find((o) => o.id === id)
  const [updating, setUpdating] = useState(false)
  const [note, setNote] = useState('')
  const [noteError, setNoteError] = useState(null)
  const [savingNote, setSavingNote] = useState(false)
  const stats = useMemo(() => customerStats(data.orders), [data.orders])

  if (!order) {
    return (
      <Card>
        <EmptyState title="Order not found" description={`We couldn’t find an order with ID ${id}.`} action={<Button to="/admin/orders">Back to orders</Button>} />
      </Card>
    )
  }

  const customer = customersById[order.customerId]
  const payments = data.payments.filter((p) => p.orderId === order.id)
  const cancelled = order.status === 'cancelled'
  const step = FLOW.indexOf(order.status)

  const addNote = async (e) => {
    e.preventDefault()
    setSavingNote(true)
    try {
      await actions.addOrderNote(order.id, note)
      setNote('')
      setNoteError(null)
      toast.success('Note added', order.id)
    } catch (err) {
      if (err instanceof ValidationError) setNoteError(err.fields.note)
      else toast.error('Could not add note', err.message)
    } finally {
      setSavingNote(false)
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-stone hover:text-ink">
            <ArrowLeft className="size-4" /> Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-[1.75rem] leading-tight sm:text-[2rem]">Order {order.id}</h1>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-1 text-[0.82rem] text-stone">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
          <Button icon={RefreshCcw} onClick={() => setUpdating(true)} disabled={!ORDER_STATUSES[order.status].next.length}>
            Update status
          </Button>
        </div>
      </div>

      {/* Progress */}
      <Card className="mb-6 p-5 sm:p-6">
        {cancelled ? (
          <p className="text-[0.85rem] text-stone">
            This order was <strong className="text-danger">cancelled</strong> {formatDateTime(order.history.findLast((h) => h.status === 'cancelled')?.at)}.
          </p>
        ) : (
          <ol className="grid grid-cols-4 gap-2" aria-label="Fulfilment progress">
            {FLOW.map((s, i) => {
              const done = i <= step
              const at = order.history.find((h) => h.status === s)?.at
              return (
                <li key={s} className="relative" aria-current={i === step ? 'step' : undefined}>
                  <div className={`h-1 rounded-full ${done ? 'bg-gold' : 'bg-sand'}`} />
                  <div className="mt-3 flex items-center gap-2">
                    <span className={`grid size-5 shrink-0 place-items-center rounded-full ${done ? 'bg-ink text-white' : 'bg-sand text-stone'}`}>{done ? <Check className="size-3" strokeWidth={3} /> : <span className="text-[0.6rem] font-bold">{i + 1}</span>}</span>
                    <span className={`truncate text-[0.78rem] font-semibold ${done ? 'text-ink' : 'text-stone'}`}>{ORDER_STATUSES[s].label}</span>
                  </div>
                  <p className="mt-0.5 hidden pl-7 text-[0.7rem] text-stone sm:block">{at ? formatDateTime(at) : '—'}</p>
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Purchased products" description={`${order.items.reduce((s, l) => s + l.quantity, 0)} item(s)`} />
            <CardBody>
              <ul className="divide-y divide-hairline">
                {order.items.map((l) => {
                  const product = productsById[l.productId]
                  return (
                    <li key={l.productId} className="flex items-center gap-4 py-3 first:pt-0">
                      <ProductThumb product={product ?? { name: l.name, image: null, visual: { shape: 'bottle', tint: '#efe3cc' } }} size="lg" />
                      <div className="min-w-0 flex-1">
                        {product ? (
                          <Link to={`/admin/products/${product.id}/edit`} className="font-semibold hover:text-gold-ink">
                            {l.name}
                          </Link>
                        ) : (
                          <p className="font-semibold">{l.name} <span className="text-[0.72rem] font-normal text-stone">(product deleted)</span></p>
                        )}
                        <p className="text-[0.75rem] text-stone">{l.sku}</p>
                        <p className="mt-0.5 text-[0.8rem] text-stone">
                          {formatNaira(l.unitPrice)} × {l.quantity}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums">{formatNaira(l.lineTotal)}</p>
                    </li>
                  )
                })}
              </ul>
              <dl className="mt-4 space-y-2 border-t border-hairline pt-4 text-[0.85rem]">
                <div className="flex justify-between">
                  <dt className="text-stone">Subtotal</dt>
                  <dd className="tabular-nums">{formatNaira(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone">Delivery ({order.shipping.state})</dt>
                  <dd className="tabular-nums">{formatNaira(order.deliveryFee)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-stone">Discount</dt>
                    <dd className="tabular-nums">−{formatNaira(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-hairline pt-3 text-base">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-serif text-xl tabular-nums">{formatNaira(order.total)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Order history" description="Status changes and internal notes" />
            <CardBody>
              <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[0.4375rem] before:top-2 before:w-px before:bg-hairline">
                {[...order.history].reverse().map((h, i) => (
                  <li key={i} className="relative flex gap-4">
                    <span className={`relative mt-1 size-3.5 shrink-0 rounded-full ring-4 ring-white ${h.kind === 'note' ? 'bg-line' : i === 0 ? 'bg-gold' : 'bg-ink/70'}`} />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[0.84rem] font-semibold">
                        {h.kind === 'note' ? 'Note added' : ORDER_STATUSES[h.status]?.label}
                        <span className="text-[0.72rem] font-normal text-stone">
                          {formatDateTime(h.at)} · by {h.by}
                        </span>
                      </p>
                      {h.note && <p className="mt-0.5 text-[0.82rem] text-stone">{h.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
              <form onSubmit={addNote} className="mt-6 border-t border-hairline pt-5" noValidate>
                <FormField label="Add an internal note" error={noteError}>
                  <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Visible to admins only" maxLength={300} />
                </FormField>
                <Button type="submit" size="sm" variant="secondary" icon={MessageSquarePlus} loading={savingNote} className="mt-3">
                  Add note
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Customer" />
            <CardBody>
              {customer ? (
                <>
                  <Link to={`/admin/customers/${customer.id}`} className="group flex items-center gap-3">
                    <Avatar name={customer.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold group-hover:text-gold-ink">{customer.name}</span>
                      <span className="block text-[0.75rem] text-stone">{stats[customer.id]?.orderCount ?? 0} orders · {formatNaira(stats[customer.id]?.totalSpent ?? 0)} spent</span>
                    </span>
                  </Link>
                  <ul className="mt-4 space-y-2.5 text-[0.82rem]">
                    <li className="flex items-center gap-2.5">
                      <Mail className="size-4 shrink-0 text-stone" />
                      <a href={`mailto:${customer.email}`} className="truncate hover:text-gold-ink">
                        {customer.email}
                      </a>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Phone className="size-4 shrink-0 text-stone" />
                      <a href={`tel:${customer.phone.replace(/\s/g, '')}`} className="hover:text-gold-ink">
                        {customer.phone}
                      </a>
                    </li>
                  </ul>
                </>
              ) : (
                <p className="flex items-center gap-2 text-stone">
                  <User className="size-4" /> Customer record not found.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Delivery address" />
            <CardBody>
              <p className="flex gap-2.5 text-[0.84rem] leading-relaxed">
                <MapPin className="mt-0.5 size-4 shrink-0 text-stone" />
                <span>
                  {order.shipping.address}
                  <br />
                  {order.shipping.city}, {order.shipping.state}
                  <br />
                  Nigeria
                </span>
              </p>
              {order.notes && <p className="mt-3 rounded-xl bg-champagne/30 px-3 py-2 text-[0.8rem] italic text-stone">“{order.notes}”</p>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Payment" />
            <CardBody>
              <DetailList
                items={[
                  ['Status', <PaymentStatusBadge key="s" status={order.paymentStatus} />],
                  ['Method', order.paymentMethod],
                  ['Amount', formatNaira(order.total)],
                ]}
              />
              {payments.length > 0 && (
                <div className="mt-4 border-t border-hairline pt-4">
                  <p className="mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-stone">Transactions</p>
                  <ul className="space-y-2">
                    {payments.map((p) => (
                      <li key={p.reference} className="flex items-center gap-2 text-[0.78rem]">
                        <CreditCard className="size-3.5 shrink-0 text-stone" />
                        <span className="min-w-0 flex-1 truncate font-mono text-[0.72rem]">{p.reference}</span>
                        <span className="text-stone">{PAYMENT_PROVIDERS[p.provider]?.label}</span>
                        <PaymentStatusBadge status={p.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <UpdateStatusModal order={updating ? order : null} onClose={() => setUpdating(false)} />
    </>
  )
}
