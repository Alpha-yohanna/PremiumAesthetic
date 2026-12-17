import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Modal, { ConfirmDialog } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/Controls'
import { FormField, Input, Textarea } from '../components/ui/Form'
import { useAdminData } from '../state/AdminDataContext'
import { useToast } from '../state/ToastContext'
import { ValidationError } from '../services/adminRepository'
import { productSales } from '../lib/selectors'
import { formatNaira } from '../lib/format'

export default function Categories() {
  const { data, actions } = useAdminData()
  const toast = useToast()
  const [editing, setEditing] = useState(null) // null | 'new' | category
  const [form, setForm] = useState({ name: '', description: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  const stats = useMemo(() => {
    const sales = productSales(data.orders)
    const out = {}
    for (const c of data.categories) out[c.id] = { products: 0, active: 0, revenue: 0, units: 0 }
    for (const p of data.products) {
      const s = out[p.category]
      if (!s) continue
      s.products++
      if (p.status === 'active') s.active++
      s.revenue += sales[p.id]?.revenue ?? 0
      s.units += sales[p.id]?.units ?? 0
    }
    return out
  }, [data])
  const maxRevenue = Math.max(1, ...Object.values(stats).map((s) => s.revenue))

  const open = (c) => {
    setEditing(c)
    setForm(c === 'new' ? { name: '', description: '' } : { name: c.name, description: c.description ?? '' })
    setErrors({})
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const saved = await actions.saveCategory(form, editing === 'new' ? null : editing.id)
      toast.success(editing === 'new' ? 'Category created' : 'Category updated', saved.name)
      setEditing(null)
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields)
      else toast.error('Could not save category', err.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    try {
      await actions.deleteCategory(toDelete.id)
      toast.success('Category deleted', toDelete.name)
    } catch (err) {
      toast.error('Category not deleted', err.message)
    }
    setToDelete(null)
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organise your catalogue so customers can find products quickly."
        actions={
          <Button icon={Plus} onClick={() => open('new')}>
            Add category
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.categories.map((c) => {
          const s = stats[c.id]
          return (
            <Card key={c.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-champagne/50 text-gold-ink">
                  <Tags className="size-[1.1rem]" strokeWidth={1.7} />
                </span>
                <div className="flex">
                  <Button size="icon-sm" variant="ghost" icon={Pencil} onClick={() => open(c)} aria-label={`Edit ${c.name}`} />
                  <Button size="icon-sm" variant="danger-ghost" icon={Trash2} onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`} />
                </div>
              </div>
              <h2 className="mt-4 font-serif text-xl">{c.name}</h2>
              <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-[0.8rem] text-stone">{c.description || 'No description.'}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-hairline pt-4">
                <div>
                  <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-stone">Products</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">
                    {s.products} <span className="text-[0.75rem] font-normal text-stone">({s.active} active)</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-stone">Revenue</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{formatNaira(s.revenue)}</dd>
                </div>
              </dl>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
                <div className="h-full rounded-full bg-gold" style={{ width: `${(s.revenue / maxRevenue) * 100}%` }} />
              </div>
              <Link to={`/admin/products?category=${c.id}`} className="mt-4 text-[0.8rem] font-semibold text-gold-ink hover:underline">
                View products →
              </Link>
            </Card>
          )
        })}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New category' : 'Edit category'}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              Save category
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={save} noValidate className="space-y-4">
          <FormField label="Name" error={errors.name} required>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={60} />
          </FormField>
          <FormField label="Description" optional>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        title="Delete this category?"
        message={
          stats[toDelete?.id]?.products ? (
            <>
              <strong className="text-ink">{toDelete?.name}</strong> still contains {stats[toDelete.id].products} product(s). Move them to another category before deleting it.
            </>
          ) : (
            <>
              <strong className="text-ink">{toDelete?.name}</strong> will be removed. This cannot be undone.
            </>
          )
        }
      />
    </>
  )
}
