import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Save, Star, Trash2, UploadCloud } from 'lucide-react'
import Card, { CardBody, CardHeader } from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import ProductThumb from '../../components/ui/ProductThumb'
import EmptyState from '../../components/ui/EmptyState'
import { ConfirmDialog } from '../../components/ui/Modal'
import { StockBadge } from '../../components/ui/Badge'
import { FormField, Input, PrefixInput, Select, Textarea, Toggle } from '../../components/ui/Form'
import { PRODUCT_STATUSES } from '../../config/constants'
import { useAdminData } from '../../state/AdminDataContext'
import { useToast } from '../../state/ToastContext'
import { ValidationError } from '../../services/adminRepository'
import { prepareImage, validateImage } from '../../lib/image'
import { stockStatus } from '../../lib/selectors'
import { formatNaira } from '../../lib/format'

const TINTS = ['#efe3cc', '#d9e5dc', '#e9f0ea', '#e6d3b8']
const SHAPES = ['dropper', 'pump', 'jar', 'tube', 'bottle']

const toForm = (p, settings) => ({
  name: p?.name ?? '',
  shortDescription: p?.shortDescription ?? '',
  description: p?.description ?? '',
  category: p?.category ?? '',
  price: p?.price != null ? String(p.price) : '',
  salePrice: p?.salePrice != null ? String(p.salePrice) : '',
  stock: p?.stock != null ? String(p.stock) : '0',
  lowStockThreshold: String(p?.lowStockThreshold ?? settings.lowStockThreshold),
  status: p?.status ?? 'active',
  featured: p?.featured ?? false,
  size: p?.size ?? '',
  image: p?.image ?? null,
  visual: p?.visual ?? { shape: 'dropper', tint: TINTS[0] },
})

const num = (s) => (s === '' || s == null ? NaN : Number(s))

export default function ProductEditor() {
  const { id } = useParams()
  const { data, productsById, actions } = useAdminData()
  const toast = useToast()
  const navigate = useNavigate()
  const existing = id ? productsById[id] : null
  const [form, setForm] = useState(() => toForm(existing, data.settings))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fileInput = useRef(null)

  if (id && !existing) {
    return (
      <Card>
        <EmptyState title="Product not found" description="It may have been deleted." action={<Button to="/admin/products">Back to products</Button>} />
      </Card>
    )
  }

  const set = (k) => (e) => {
    const v = e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const handleFile = async (file) => {
    if (!file) return
    const problem = validateImage(file)
    if (problem) return setErrors((x) => ({ ...x, image: problem }))
    setUploading(true)
    try {
      const image = await prepareImage(file)
      setForm((f) => ({ ...f, image }))
      setErrors((x) => ({ ...x, image: undefined }))
    } catch (err) {
      setErrors((x) => ({ ...x, image: err.message }))
    } finally {
      setUploading(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    const input = {
      ...form,
      price: num(form.price),
      salePrice: form.salePrice === '' ? null : num(form.salePrice),
      stock: num(form.stock),
      lowStockThreshold: num(form.lowStockThreshold),
    }
    setSaving(true)
    try {
      const saved = existing ? await actions.updateProduct(existing.id, input) : await actions.createProduct(input)
      toast.success(existing ? 'Product updated' : 'Product created', saved.name)
      navigate('/admin/products')
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrors(err.fields)
        toast.error('Please check the form', err.message)
        document.querySelector('[aria-invalid="true"]')?.focus()
      } else toast.error('Could not save product', err.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    try {
      await actions.deleteProduct(existing.id)
      toast.success('Product deleted', existing.name)
      navigate('/admin/products')
    } catch (err) {
      toast.error('Could not delete product', err.message)
    }
  }

  const preview = { ...form, name: form.name || 'Product name', stock: num(form.stock) || 0, lowStockThreshold: num(form.lowStockThreshold) || 0 }
  const discount = num(form.salePrice) > 0 && num(form.price) > num(form.salePrice) ? Math.round((1 - num(form.salePrice) / num(form.price)) * 100) : null

  return (
    <form onSubmit={submit} noValidate>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-stone hover:text-ink">
            <ArrowLeft className="size-4" /> Products
          </Link>
          <h1 className="mt-2 font-serif text-[1.75rem] leading-tight sm:text-[2rem]">{existing ? `Edit ${existing.name}` : 'Add a new product'}</h1>
          {existing && <p className="mt-1 text-[0.8rem] text-stone">SKU {existing.sku}</p>}
        </div>
        <div className="flex gap-2">
          {existing && (
            <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          )}
          <Button variant="secondary" to="/admin/products">
            Cancel
          </Button>
          <Button type="submit" icon={Save} loading={saving}>
            {existing ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Product details" description="What customers see on the product page." />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <FormField label="Product name" error={errors.name} required className="sm:col-span-2">
                <Input value={form.name} onChange={set('name')} placeholder="e.g. Radiance Vitamin C Serum" maxLength={120} />
              </FormField>
              <FormField label="Category" error={errors.category} required>
                <Select value={form.category} onChange={set('category')}>
                  <option value="">Choose a category…</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Size / volume" optional>
                <Input value={form.size} onChange={set('size')} placeholder="e.g. 30 ml" />
              </FormField>
              <FormField label="Short description" optional hint="One line shown on product cards." className="sm:col-span-2">
                <Input value={form.shortDescription} onChange={set('shortDescription')} maxLength={140} />
              </FormField>
              <FormField label="Full description" error={errors.description} required hint={`${form.description.length} characters`} className="sm:col-span-2">
                <Textarea rows={6} value={form.description} onChange={set('description')} placeholder="Benefits, key ingredients, how to use…" />
              </FormField>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Product image" description="JPG, PNG or WebP, up to 5 MB. Square images look best." />
            <CardBody>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  handleFile(e.dataTransfer.files?.[0])
                }}
                className={`flex flex-col items-center gap-5 rounded-2xl border-2 border-dashed p-6 transition-colors sm:flex-row ${dragOver ? 'border-gold bg-champagne/25' : errors.image ? 'border-danger/50' : 'border-line bg-ivory/50'}`}
              >
                <ProductThumb product={preview} size="xl" className="!size-28" />
                <div className="flex-1 text-center sm:text-left">
                  <p className="flex items-center justify-center gap-2 text-[0.88rem] font-semibold sm:justify-start">
                    <UploadCloud className="size-4 text-gold-ink" /> Drag an image here, or
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <Button variant="secondary" size="sm" icon={ImagePlus} loading={uploading} onClick={() => fileInput.current?.click()}>
                      {form.image ? 'Replace image' : 'Upload image'}
                    </Button>
                    {form.image && (
                      <Button variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, image: null }))}>
                        Remove
                      </Button>
                    )}
                  </div>
                  <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => handleFile(e.target.files?.[0])} />
                  {errors.image && (
                    <p role="alert" className="mt-2 text-[0.75rem] font-medium text-danger">
                      {errors.image}
                    </p>
                  )}
                  {!form.image && <p className="mt-2 text-[0.75rem] text-stone">No photo yet — an on-brand illustration is shown instead.</p>}
                </div>
              </div>
              {!form.image && (
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <fieldset className="flex items-center gap-2">
                    <legend className="sr-only">Illustration shape</legend>
                    <span className="text-[0.75rem] font-semibold text-stone">Shape</span>
                    {SHAPES.map((s) => (
                      <button key={s} type="button" aria-pressed={form.visual.shape === s} onClick={() => setForm((f) => ({ ...f, visual: { ...f.visual, shape: s } }))} className={`rounded-full px-2.5 py-1 text-[0.72rem] font-semibold capitalize ${form.visual.shape === s ? 'bg-ink text-white' : 'bg-sand text-stone hover:text-ink'}`}>
                        {s}
                      </button>
                    ))}
                  </fieldset>
                  <fieldset className="flex items-center gap-2">
                    <legend className="sr-only">Illustration tint</legend>
                    <span className="text-[0.75rem] font-semibold text-stone">Tint</span>
                    {TINTS.map((t) => (
                      <button key={t} type="button" aria-label={`Tint ${t}`} aria-pressed={form.visual.tint === t} onClick={() => setForm((f) => ({ ...f, visual: { ...f.visual, tint: t } }))} className={`size-6 rounded-full border ${form.visual.tint === t ? 'ring-2 ring-ink ring-offset-2' : 'border-line'}`} style={{ background: t }} />
                    ))}
                  </fieldset>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Pricing" description="All prices are in Nigerian Naira (₦), whole amounts." />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <FormField label="Regular price" error={errors.price} required>
                <PrefixInput prefix="₦" type="number" inputMode="numeric" min="1" step="1" value={form.price} onChange={set('price')} placeholder="0" />
              </FormField>
              <FormField label="Discounted price" optional error={errors.salePrice} hint={discount ? `${discount}% off — customers pay ${formatNaira(num(form.salePrice))}` : 'Leave empty for no discount.'}>
                <PrefixInput prefix="₦" type="number" inputMode="numeric" min="1" step="1" value={form.salePrice} onChange={set('salePrice')} placeholder="—" />
              </FormField>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Inventory" description="Stock status updates automatically from the quantity." />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <FormField label="Available quantity" error={errors.stock} required>
                <Input type="number" inputMode="numeric" min="0" step="1" value={form.stock} onChange={set('stock')} className="tabular-nums" />
              </FormField>
              <FormField label="Low-stock threshold" error={errors.lowStockThreshold} required hint="Show a Low Stock warning at or below this quantity.">
                <Input type="number" inputMode="numeric" min="0" step="1" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} className="tabular-nums" />
              </FormField>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Visibility" />
            <CardBody className="space-y-5">
              <FormField label="Product status">
                <Select value={form.status} onChange={set('status')}>
                  {Object.entries(PRODUCT_STATUSES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <p className="-mt-3 text-[0.75rem] text-stone">Only active products are visible to customers.</p>
              <Toggle checked={form.featured} onChange={set('featured')} label="Featured product" description="Highlight on the homepage and in collections." />
            </CardBody>
          </Card>

          <Card className="xl:sticky xl:top-24">
            <CardHeader title="Preview" description="How the product card will look." />
            <CardBody>
              <div className="overflow-hidden rounded-xl border border-hairline">
                <div className="relative aspect-square bg-ivory">
                  <ProductThumb product={preview} className="!size-full rounded-none border-0" />
                  {form.featured && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[0.68rem] font-semibold text-gold-ink">
                      <Star className="size-3 fill-gold text-gold" /> Featured
                    </span>
                  )}
                  {discount && <span className="absolute right-3 top-3 rounded-full bg-ink px-2 py-0.5 text-[0.68rem] font-semibold text-white">−{discount}%</span>}
                </div>
                <div className="p-4">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-stone">{data.categories.find((c) => c.id === form.category)?.name ?? 'Category'}</p>
                  <p className="mt-1 font-serif text-lg leading-snug">{preview.name}</p>
                  <p className="mt-1 text-[0.85rem]">
                    {discount ? (
                      <>
                        <span className="font-semibold">{formatNaira(num(form.salePrice))}</span> <s className="text-stone">{formatNaira(num(form.price))}</s>
                      </>
                    ) : num(form.price) > 0 ? (
                      <span className="font-semibold">{formatNaira(num(form.price))}</span>
                    ) : (
                      <span className="text-stone">Set a price</span>
                    )}
                  </p>
                  <div className="mt-3">
                    <StockBadge status={stockStatus(preview)} />
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {existing && (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={remove}
          title="Delete this product?"
          message={
            <>
              <strong className="text-ink">{existing.name}</strong> will be permanently removed. This cannot be undone.
            </>
          }
          confirmLabel="Delete product"
        />
      )}
    </form>
  )
}
