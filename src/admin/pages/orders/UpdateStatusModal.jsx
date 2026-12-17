import { useState } from 'react'
import Modal from '../../components/ui/Modal'
import Button from '../../components/ui/Button'
import { OrderStatusBadge } from '../../components/ui/Badge'
import { FormField, Textarea } from '../../components/ui/Form'
import { ORDER_STATUSES } from '../../config/constants'
import { useAdminData } from '../../state/AdminDataContext'
import { useToast } from '../../state/ToastContext'

/** Moves an order to its next fulfilment status, with an optional note. */
export default function UpdateStatusModal({ order, onClose }) {
  const { actions } = useAdminData()
  const toast = useToast()
  const next = order ? ORDER_STATUSES[order.status].next : []
  const [status, setStatus] = useState(next[0] ?? '')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  // Reset the form whenever a different order is opened.
  const [forId, setForId] = useState(order?.id)
  if (order?.id !== forId) {
    setForId(order?.id)
    setStatus(next[0] ?? '')
    setNote('')
  }

  const save = async () => {
    setSaving(true)
    try {
      await actions.updateOrderStatus(order.id, status, note)
      toast.success('Order updated', `${order.id} is now ${ORDER_STATUSES[status].label.toLowerCase()}.`)
      onClose()
    } catch (err) {
      toast.error('Could not update order', err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title="Update order status"
      description={order ? `${order.id}` : ''}
      size="sm"
      footer={
        next.length ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving} variant={status === 'cancelled' ? 'danger' : 'primary'}>
              {status === 'cancelled' ? 'Cancel order' : 'Update status'}
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {order && (
        <div className="space-y-5">
          <p className="flex items-center gap-2 text-[0.85rem] text-stone">
            Current status <OrderStatusBadge status={order.status} />
          </p>
          {next.length === 0 ? (
            <p className="rounded-xl bg-sand px-4 py-3 text-[0.85rem] text-stone">This order is {ORDER_STATUSES[order.status].label.toLowerCase()} — no further status changes are available.</p>
          ) : (
            <>
              <fieldset>
                <legend className="admin-label">Move to</legend>
                <div className="grid gap-2">
                  {next.map((s) => (
                    <label key={s} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${status === s ? 'border-ink bg-ivory' : 'border-line hover:border-gold/50'}`}>
                      <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="accent-ink" />
                      <OrderStatusBadge status={s} />
                      <span className="text-[0.78rem] text-stone">
                        {s === 'processing' && 'Payment confirmed, preparing the order'}
                        {s === 'shipped' && 'Handed over to the courier'}
                        {s === 'delivered' && 'Customer has received the order'}
                        {s === 'cancelled' && 'Items return to stock'}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <FormField label="Note for order history" optional hint="e.g. courier name and tracking number.">
                <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
              </FormField>
              {status === 'cancelled' && order.paymentStatus === 'success' && (
                <p className="rounded-xl border border-gold/40 bg-champagne/30 px-4 py-3 text-[0.8rem] text-stone">This order was paid. Cancelling does not issue a refund — process the refund in your payment provider’s dashboard.</p>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
