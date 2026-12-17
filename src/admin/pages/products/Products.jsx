import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Archive, Eye, EyeOff, Package, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import DataTable from '../../components/ui/DataTable'
import EmptyState from '../../components/ui/EmptyState'
import ProductThumb from '../../components/ui/ProductThumb'
import { ConfirmDialog } from '../../components/ui/Modal'
import { ProductStatusBadge, StockBadge } from '../../components/ui/Badge'
import { ActionMenu, FilterTabs, PageHeader, SearchInput, Toolbar } from '../../components/ui/Controls'
import { Select } from '../../components/ui/Form'
import { STOCK_STATUSES } from '../../config/constants'
import { useAdminData } from '../../state/AdminDataContext'
import { useToast } from '../../state/ToastContext'
import { effectivePrice, stockStatus } from '../../lib/selectors'
import { formatDate, formatNaira } from '../../lib/format'

export default function Products() {
  const { data, categoriesById, actions } = useAdminData()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'all'
  const category = params.get('category') ?? 'all'
  const stock = params.get('stock') ?? 'all'
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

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
    const c = { all: data.products.length, active: 0, draft: 0, archived: 0 }
    for (const p of data.products) c[p.status]++
    return c
  }, [data.products])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return data.products.filter(
      (p) =>
        (status === 'all' || p.status === status) &&
        (category === 'all' || p.category === category) &&
        (stock === 'all' || stockStatus(p) === stock) &&
        (!term || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || categoriesById[p.category]?.name.toLowerCase().includes(term)),
    )
  }, [data.products, q, status, category, stock, categoriesById])

  const quickUpdate = async (p, patch, message) => {
    try {
      await actions.updateProduct(p.id, patch)
      toast.success(message, p.name)
    } catch (err) {
      toast.error('Could not update product', err.message)
    }
  }

  const confirmDelete = async () => {
    const p = toDelete
    const index = data.products.findIndex((x) => x.id === p.id)
    setDeleting(true)
    try {
      await actions.deleteProduct(p.id)
    } catch (err) {
      toast.error('Could not delete product', err.message)
      return
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
    toast.success('Product deleted', `${p.name} was removed from your catalogue.`, {
      duration: 7000,
      action: { label: 'Undo', onClick: () => actions.restore('products', p, index) },
    })
  }

  const filtered = q || status !== 'all' || category !== 'all' || stock !== 'all'

  return (
    <>
      <PageHeader
        title="Products"
        description="Create, edit and organise everything you sell. Prices are in Nigerian Naira (₦)."
        actions={
          <Button icon={Plus} to="/admin/products/new">
            Add product
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <Toolbar>
          <FilterTabs
            label="Product status"
            value={status}
            onChange={(v) => setParam('status', v)}
            options={[
              { value: 'all', label: 'All', count: counts.all },
              { value: 'active', label: 'Active', count: counts.active },
              { value: 'draft', label: 'Draft', count: counts.draft },
              { value: 'archived', label: 'Archived', count: counts.archived },
            ]}
          />
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto] lg:w-auto">
            <SearchInput value={q} onChange={(v) => setParam('q', v, '')} placeholder="Search name, SKU or category" className="lg:w-72" />
            <Select value={category} onChange={(e) => setParam('category', e.target.value)} aria-label="Filter by category" className="sm:w-44">
              <option value="all">All categories</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={stock} onChange={(e) => setParam('stock', e.target.value)} aria-label="Filter by stock level" className="sm:w-40">
              <option value="all">Any stock level</option>
              {Object.entries(STOCK_STATUSES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>
        </Toolbar>

        <DataTable
          rows={rows}
          caption="Products"
          initialSort={{ key: 'added', dir: 'desc' }}
          onRowClick={(p) => navigate(`/admin/products/${p.id}/edit`)}
          empty={
            <EmptyState
              icon={Package}
              title={filtered ? 'No products match your filters' : 'No products yet'}
              description={filtered ? 'Try a different search term or clear the filters.' : 'Add your first product to start selling.'}
              action={
                filtered ? (
                  <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                    Clear filters
                  </Button>
                ) : (
                  <Button icon={Plus} to="/admin/products/new">
                    Add product
                  </Button>
                )
              }
            />
          }
          columns={[
            {
              key: 'name',
              header: 'Product',
              primary: true,
              sortValue: (p) => p.name,
              render: (p) => (
                <div className="flex items-center gap-3">
                  <ProductThumb product={p} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <span className="truncate">{p.name}</span>
                      {p.featured && <Star className="size-3.5 shrink-0 fill-gold text-gold" aria-label="Featured" />}
                    </p>
                    <p className="text-[0.74rem] text-stone">{p.sku}{p.size ? ` · ${p.size}` : ''}</p>
                  </div>
                </div>
              ),
            },
            { key: 'category', header: 'Category', sortValue: (p) => categoriesById[p.category]?.name, render: (p) => <span className="text-stone">{categoriesById[p.category]?.name ?? '—'}</span> },
            {
              key: 'price',
              header: 'Price',
              align: 'right',
              sortValue: effectivePrice,
              render: (p) =>
                p.salePrice != null ? (
                  <span className="whitespace-nowrap">
                    <span className="font-semibold">{formatNaira(p.salePrice)}</span>{' '}
                    <s className="text-[0.75rem] text-stone">{formatNaira(p.price)}</s>
                  </span>
                ) : (
                  <span className="font-semibold">{formatNaira(p.price)}</span>
                ),
            },
            {
              key: 'stock',
              header: 'Stock',
              sortValue: (p) => p.stock,
              render: (p) => (
                <div className="flex items-center gap-2">
                  <span className="w-7 text-right font-semibold tabular-nums">{p.stock}</span>
                  <StockBadge status={stockStatus(p)} />
                </div>
              ),
            },
            { key: 'status', header: 'Status', sortValue: (p) => p.status, render: (p) => <ProductStatusBadge status={p.status} /> },
            { key: 'added', header: 'Date added', sortValue: (p) => p.createdAt, render: (p) => <span className="whitespace-nowrap text-stone">{formatDate(p.createdAt)}</span> },
            {
              key: 'actions',
              header: <span className="sr-only">Actions</span>,
              align: 'right',
              hideOnMobile: false,
              render: (p) => (
                <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <Button size="icon-sm" variant="ghost" icon={Pencil} to={`/admin/products/${p.id}/edit`} aria-label={`Edit ${p.name}`} />
                  <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`} />
                  <ActionMenu
                    label={`More actions for ${p.name}`}
                    items={[
                      { label: p.featured ? 'Remove from featured' : 'Mark as featured', icon: Star, onClick: () => quickUpdate(p, { featured: !p.featured }, p.featured ? 'Removed from featured' : 'Marked as featured') },
                      p.status === 'active'
                        ? { label: 'Move to draft', icon: EyeOff, onClick: () => quickUpdate(p, { status: 'draft' }, 'Moved to draft') }
                        : { label: 'Publish (set active)', icon: Eye, onClick: () => quickUpdate(p, { status: 'active' }, 'Product is now active') },
                      p.status !== 'archived' && { label: 'Archive', icon: Archive, onClick: () => quickUpdate(p, { status: 'archived' }, 'Product archived') },
                      { label: 'Delete', icon: Trash2, danger: true, onClick: () => setToDelete(p) },
                    ]}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this product?"
        message={
          <>
            <strong className="text-ink">{toDelete?.name}</strong> will be permanently removed from your catalogue and the store. Past orders that include it are not affected.
            <br />
            <span className="mt-2 block">Tip: choose <em>Archive</em> instead if you might sell it again.</span>
          </>
        }
        confirmLabel="Delete product"
      />
    </>
  )
}
