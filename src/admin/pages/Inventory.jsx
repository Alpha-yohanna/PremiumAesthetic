import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Boxes, CheckCircle2, PackageX, SlidersHorizontal, Warehouse } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import StatCard from '../components/ui/StatCard'
import DataTable from '../components/ui/DataTable'
import EmptyState from '../components/ui/EmptyState'
import Modal from '../components/ui/Modal'
import ProductThumb from '../components/ui/ProductThumb'
import { StockBadge } from '../components/ui/Badge'
import { FilterTabs, PageHeader, SearchInput, Toolbar } from '../components/ui/Controls'
import { FormField, Input, Select } from '../components/ui/Form'
import { STOCK_MOVEMENT_TYPES } from '../config/constants'
import { useAdminData } from '../state/AdminDataContext'
import { useToast } from '../state/ToastContext'
import { ValidationError } from '../services/adminRepository'
import { stockStatus } from '../lib/selectors'
import { formatNaira, formatNumber, timeAgo } from '../lib/format'

function AdjustStockModal({ product, onClose }) {
  const { actions } = useAdminData()
  const toast = useToast()
  const [mode, setMode] = useState('add')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('restock')
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [forId, setForId] = useState(product?.id)
  if (product?.id !== forId) {
    setForId(product?.id)
    setMode('add')
    setQuantity('')
    setReason('restock')
    setNote('')
    setError(null)
  }

  const qty = Number(quantity)
  const valid = quantity !== '' && Number.isInteger(qty) && qty >= 0
  const target = product && valid ? (mode === 'set' ? qty : mode === 'add' ? product.stock + qty : product.stock - qty) : null

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await actions.adjustStock(product.id, { mode, quantity: quantity === '' ? NaN : qty, reason: mode === 'add' ? reason : mode === 'remove' ? (reason === 'restock' || reason === 'return' ? 'adjustment' : reason) : 'adjustment', note })
      toast.success('Stock updated', `${product.name}: ${updated.stock} in stock`)
      onClose()
    } catch (err) {
      if (err instanceof ValidationError) setError(err.fields.quantity)
      else toast.error('Could not update stock', err.message)
    } finally {
      setSaving(false)
    }
  }

  const MODES = [
    ['add', 'Add stock'],
    ['remove', 'Remove'],
    ['set', 'Set exact'],
  ]

  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title="Update quantity"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="stock-form" loading={saving}>
            Save quantity
          </Button>
        </>
      }
    >
      {product && (
        <form id="stock-form" onSubmit={save} noValidate className="space-y-5">
          <div className="flex items-center gap-3 rounded-xl bg-ivory p-3">
            <ProductThumb product={product} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{product.name}</p>
              <p className="text-[0.75rem] text-stone">
                Currently <strong className="text-ink">{product.stock}</strong> · threshold {product.lowStockThreshold}
              </p>
            </div>
          </div>
          <div role="radiogroup" aria-label="Adjustment type" className="grid grid-cols-3 gap-1 rounded-xl bg-sand p-1">
            {MODES.map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)} className={`h-8 rounded-lg text-[0.78rem] font-semibold transition-colors ${mode === k ? 'bg-white text-ink shadow-sm' : 'text-stone hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          <FormField label={mode === 'set' ? 'New quantity' : 'Quantity'} error={error} required>
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
                setError(null)
              }}
              className="tabular-nums"
              data-autofocus
            />
          </FormField>
          {mode === 'add' && (
            <FormField label="Reason">
              <Select value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="restock">Restock / supplier delivery</option>
                <option value="return">Customer return</option>
                <option value="adjustment">Stock count correction</option>
              </Select>
            </FormField>
          )}
          <FormField label="Note" optional>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. PO-2451" maxLength={120} />
          </FormField>
          {target != null && (
            <p className={`flex items-center justify-between rounded-xl border px-4 py-3 text-[0.82rem] ${target < 0 ? 'border-danger/30 bg-danger/5 text-danger' : 'border-hairline'}`}>
              <span>
                New quantity: <strong className="tabular-nums">{target}</strong>
              </span>
              {target >= 0 && <StockBadge status={stockStatus({ stock: target, lowStockThreshold: product.lowStockThreshold })} />}
              {target < 0 && <span>Not enough stock</span>}
            </p>
          )}
        </form>
      )}
    </Modal>
  )
}

export default function Inventory() {
  const { data, productsById } = useAdminData()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const stock = params.get('stock') ?? 'all'
  const [adjusting, setAdjusting] = useState(null)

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

  const summary = useMemo(() => {
    const s = { in_stock: 0, low_stock: 0, out_of_stock: 0, units: 0, value: 0 }
    for (const p of data.products) {
      if (p.status === 'archived') continue
      s[stockStatus(p)]++
      s.units += p.stock
      s.value += p.stock * p.price
    }
    return s
  }, [data.products])

  const lastMovement = useMemo(() => {
    const m = {}
    for (const mv of data.stockMovements) m[mv.productId] ??= mv
    return m
  }, [data.stockMovements])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return data.products.filter((p) => {
      if (p.status === 'archived') return false
      const s = stockStatus(p)
      if (stock === 'attention' ? s === 'in_stock' : stock !== 'all' && s !== stock) return false
      return !term || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term)
    })
  }, [data.products, q, stock])

  // Keep the modal in sync with live data after saving.
  const adjustingProduct = adjusting ? productsById[adjusting] : null

  return (
    <>
      <PageHeader title="Inventory" description="Monitor stock levels and record every stock movement." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="In stock" value={formatNumber(summary.in_stock)} icon={CheckCircle2} tone="success" hint="products" />
        <StatCard label="Running low" value={formatNumber(summary.low_stock)} icon={AlertTriangle} tone="warning" hint="at or below threshold" />
        <StatCard label="Out of stock" value={formatNumber(summary.out_of_stock)} icon={PackageX} tone="danger" hint="unavailable to buy" />
        <StatCard label="Total units" value={formatNumber(summary.units)} icon={Boxes} hint="across all products" />
        <StatCard label="Stock value" value={formatNaira(summary.value)} icon={Warehouse} hint="at regular price" />
      </div>

      <div className="mt-6 grid gap-6 2xl:grid-cols-[1fr_24rem]">
        <Card className="overflow-hidden">
          <Toolbar>
            <FilterTabs
              label="Stock level"
              value={stock}
              onChange={(v) => setParam('stock', v)}
              options={[
                { value: 'all', label: 'All', count: summary.in_stock + summary.low_stock + summary.out_of_stock },
                { value: 'attention', label: 'Needs attention', count: summary.low_stock + summary.out_of_stock },
                { value: 'in_stock', label: 'In Stock', count: summary.in_stock },
                { value: 'low_stock', label: 'Low Stock', count: summary.low_stock },
                { value: 'out_of_stock', label: 'Out of Stock', count: summary.out_of_stock },
              ]}
            />
            <SearchInput value={q} onChange={(v) => setParam('q', v, '')} placeholder="Search product or SKU" className="lg:w-64" />
          </Toolbar>
          <DataTable
            rows={rows}
            caption="Inventory"
            initialSort={{ key: 'stock', dir: 'asc' }}
            empty={<EmptyState icon={Warehouse} title="No products match" description="Try a different filter." />}
            columns={[
              {
                key: 'name',
                header: 'Product',
                primary: true,
                sortValue: (p) => p.name,
                render: (p) => (
                  <div className="flex items-center gap-3">
                    <ProductThumb product={p} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="text-[0.74rem] text-stone">{p.sku}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'stock',
                header: 'Available',
                sortValue: (p) => p.stock,
                render: (p) => {
                  const pct = Math.min(100, (p.stock / Math.max(1, p.lowStockThreshold * 3)) * 100)
                  const s = stockStatus(p)
                  return (
                    <div className="flex items-center gap-3">
                      <span className="w-8 text-right font-semibold tabular-nums">{p.stock}</span>
                      <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-sand lg:block" aria-hidden="true">
                        <span className={`block h-full rounded-full ${s === 'in_stock' ? 'bg-[#00876b]' : s === 'low_stock' ? 'bg-[#b07d22]' : ''}`} style={{ width: `${pct}%` }} />
                      </span>
                    </div>
                  )
                },
              },
              { key: 'status', header: 'Stock status', primary: true, align: 'right', sortValue: (p) => p.stock - p.lowStockThreshold, render: (p) => <StockBadge status={stockStatus(p)} /> },
              { key: 'threshold', header: 'Threshold', sortValue: (p) => p.lowStockThreshold, render: (p) => <span className="tabular-nums text-stone">{p.lowStockThreshold}</span> },
              {
                key: 'movement',
                header: 'Last movement',
                sortValue: (p) => lastMovement[p.id]?.createdAt,
                render: (p) => {
                  const m = lastMovement[p.id]
                  return m ? (
                    <span className="text-stone">
                      <span className={m.quantity > 0 ? 'text-[#0b6b55]' : 'text-[#9a3a2e]'}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span> · {timeAgo(m.createdAt)}
                    </span>
                  ) : (
                    <span className="text-stone">—</span>
                  )
                },
              },
              {
                key: 'actions',
                header: <span className="sr-only">Actions</span>,
                align: 'right',
                render: (p) => (
                  <Button size="sm" variant="secondary" icon={SlidersHorizontal} onClick={() => setAdjusting(p.id)} aria-label={`Update quantity of ${p.name}`}>
                    Update
                  </Button>
                ),
              },
            ]}
          />
        </Card>

        <Card>
          <CardHeader title="Stock movement" description="Latest restocks, sales and adjustments" />
          <CardBody>
            <ul className="divide-y divide-hairline">
              {data.stockMovements.slice(0, 14).map((m) => {
                const p = productsById[m.productId]
                const up = m.quantity > 0
                return (
                  <li key={m.id} className="flex items-center gap-3 py-2.5 first:pt-0">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${up ? 'bg-[#e6f3ee] text-[#0b6b55]' : 'bg-[#f8e9e6] text-[#9a3a2e]'}`}>
                      {up ? <ArrowUpRight className="size-4" /> : <ArrowDownLeft className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.82rem] font-semibold">{p?.name ?? 'Deleted product'}</p>
                      <p className="truncate text-[0.72rem] text-stone">
                        {STOCK_MOVEMENT_TYPES[m.type]?.label}
                        {m.reference ? ` · ${m.reference}` : ''}
                        {m.note ? ` · ${m.note}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-[0.82rem] font-semibold tabular-nums ${up ? 'text-[#0b6b55]' : 'text-[#9a3a2e]'}`}>{up ? `+${m.quantity}` : m.quantity}</p>
                      <p className="text-[0.7rem] text-stone">{timeAgo(m.createdAt)}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardBody>
        </Card>
      </div>

      <AdjustStockModal product={adjustingProduct} onClose={() => setAdjusting(null)} />
    </>
  )
}
