import { Fragment, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, RefreshCw } from 'lucide-react'
import Logo from '../components/ui/Logo'
import Field, { Notice } from '../components/ui/Field'
import { StatusPill, ORDER_STATUS_LABELS } from '../components/shop/OrderDetails'
import { api } from '../lib/api'
import { formatNaira } from '../lib/format'
import { BookingPaymentBadge } from '../admin/components/ui/Badge'
import { useCatalog } from '../state/CatalogContext'
import { getSession, getToken, signOut } from '../admin/services/authService'

const TOKEN_KEY = 'psa-admin-token'
// Stands for "use the dashboard's Supabase session" instead of an ADMIN_TOKEN.
const DASHBOARD_SESSION = 'session'
const ADMIN_ORDER_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled', 'refunded']
const BOOKING_STATUSES = ['requested', 'confirmed', 'completed', 'cancelled', 'no_show']
const fmt = (iso) => new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }).format(new Date(iso))

const btn = 'inline-flex h-10 items-center justify-center gap-2 border px-4 text-xs font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-50'
const btnDark = `${btn} border-ink bg-ink text-white hover:bg-turquoise hover:text-ink`
const btnOutline = `${btn} border-line bg-white text-ink hover:border-ink`
const cell = 'border-b border-line px-3 py-3 align-top text-sm'

function useAdminApi(token, onUnauthorised) {
  return useCallback(
    async (path, opts) => {
      try {
        return await api(`/admin${path}`, { ...opts, token: token === DASHBOARD_SESSION ? await getToken() : token })
      } catch (err) {
        if (err.status === 401) onUnauthorised()
        throw err
      }
    },
    [token, onUnauthorised],
  )
}

function Login({ onLogin }) {
  const [token, setToken] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api('/admin/summary', { token })
      sessionStorage.setItem(TOKEN_KEY, token)
      onLogin(token)
    } catch (err) {
      setError(err.unreachable ? 'The API server is not reachable.' : err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid min-h-svh place-items-center bg-mist px-5">
      <form onSubmit={submit} className="w-full max-w-sm border border-line bg-white p-8">
        <div className="h-16">
          <Logo withWordmark />
        </div>
        <h1 className="mt-6 font-serif text-3xl not-italic">Admin</h1>
        <Field label="Admin token" type="password" autoComplete="current-password" value={token} onChange={(e) => setToken(e.target.value)} className="mt-6" required />
        {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        <button type="submit" disabled={busy || !token} className={`${btnDark} mt-6 w-full`}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
        <p className="mt-5 text-center text-sm text-stone">
          Have an admin account?{' '}
          <Link to="/admin/login" state={{ from: { pathname: '/admin/console' } }} className="font-semibold text-ink underline underline-offset-4">
            Sign in with email
          </Link>
        </p>
      </form>
    </div>
  )
}

function Orders({ call }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [open, setOpen] = useState(null)
  const load = useCallback(() => call('/orders').then((r) => setRows(r.orders)).catch((e) => setError(e.message)), [call])
  useEffect(() => {
    load()
  }, [load])

  const update = async (reference, status) => {
    try {
      const { order } = await call(`/orders/${reference}`, { method: 'PATCH', body: { status } })
      setRows((rs) => rs.map((r) => (r.reference === reference ? order : r)))
    } catch (e) {
      alert(e.message)
    }
  }

  if (error) return <Notice tone="error">{error}</Notice>
  if (!rows) return <p className="text-stone">Loading orders…</p>
  if (!rows.length) return <p className="text-stone">No orders yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead className="text-[0.68rem] uppercase tracking-[0.16em] text-stone">
          <tr>
            {['Reference', 'Date', 'Customer', 'Total', 'Status', 'Update'].map((h) => (
              <th key={h} className="border-b border-line px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <Fragment key={o.reference}>
              <tr className="hover:bg-mist/60">
                <td className={cell}>
                  <button type="button" className="font-mono text-xs underline underline-offset-2" onClick={() => setOpen(open === o.reference ? null : o.reference)}>
                    {o.reference}
                  </button>
                </td>
                <td className={cell}>{fmt(o.createdAt)}</td>
                <td className={cell}>
                  {o.customer.fullName}
                  <span className="block text-xs text-stone">{o.customer.phone}</span>
                </td>
                <td className={`${cell} tabular-nums`}>{formatNaira(o.total)}</td>
                <td className={cell}>
                  <StatusPill status={o.status} />
                </td>
                <td className={cell}>
                  <select
                    aria-label={`Update status of ${o.reference}`}
                    value=""
                    onChange={(e) => e.target.value && update(o.reference, e.target.value)}
                    className="h-9 border border-line bg-white px-2 text-sm"
                  >
                    <option value="">Set status…</option>
                    {ADMIN_ORDER_STATUSES.filter((s) => s !== o.status && (o.status !== 'pending_payment' || s === 'cancelled')).map((s) => (
                      <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </td>
              </tr>
              {open === o.reference && (
                <tr>
                  <td colSpan={6} className="border-b border-line bg-mist/60 px-3 py-4 text-sm">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div>
                        <p className="field-label mb-1">Items</p>
                        {o.items.map((i) => (
                          <p key={i.id}>{i.name} × {i.qty} — {formatNaira(i.lineTotal)}</p>
                        ))}
                        <p className="mt-1 text-stone">Delivery {formatNaira(o.delivery)}</p>
                      </div>
                      <div>
                        <p className="field-label mb-1">Deliver to</p>
                        <p>{o.shipping.address}, {o.shipping.city}, {o.shipping.state}</p>
                        {o.shipping.instructions && <p className="italic text-stone">{o.shipping.instructions}</p>}
                        <p className="mt-1">{o.customer.email}</p>
                      </div>
                      <div>
                        <p className="field-label mb-1">Payment</p>
                        <p>{o.provider} · {o.paidAt ? `paid ${fmt(o.paidAt)}` : 'not paid'}</p>
                        {o.history.map((h, i) => (
                          <p key={i} className="text-xs text-stone">{ORDER_STATUS_LABELS[h.status] ?? h.status} — {fmt(h.at)}{h.note ? ` (${h.note})` : ''}</p>
                        ))}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Bookings({ call }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    call('/bookings').then((r) => setRows(r.bookings)).catch((e) => setError(e.message))
  }, [call])
  const update = async (id, status) => {
    try {
      const { booking } = await call(`/bookings/${id}`, { method: 'PATCH', body: { status } })
      setRows((rs) => rs.map((r) => (r.id === id ? booking : r)))
    } catch (e) {
      alert(e.message)
    }
  }
  if (error) return <Notice tone="error">{error}</Notice>
  if (!rows) return <p className="text-stone">Loading appointments…</p>
  if (!rows.length) return <p className="text-stone">No appointment requests yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead className="text-[0.68rem] uppercase tracking-[0.16em] text-stone">
          <tr>
            {['Requested', 'Treatment', 'Preferred', 'Client', 'Payment', 'Notes', 'Status'].map((h) => (
              <th key={h} className="border-b border-line px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td className={cell}>
                {fmt(b.createdAt)}
                <span className="block font-mono text-xs text-stone">{b.id}</span>
              </td>
              <td className={cell}>{b.treatmentName}</td>
              <td className={cell}>{b.date} · {b.time ?? b.timeWindow}</td>
              <td className={cell}>
                {b.fullName}
                <span className="block text-xs text-stone">{b.phone} · {b.email}</span>
              </td>
              <td className={cell}>
                <span className="block tabular-nums">{b.price == null ? '—' : formatNaira(b.price)}</span>
                <BookingPaymentBadge status={b.paymentStatus} className="mt-1" />
                {b.paymentReference && <span className="mt-1 block font-mono text-xs text-stone">{b.paymentReference}</span>}
              </td>
              <td className={`${cell} max-w-56 text-stone`}>{b.notes ?? '—'}</td>
              <td className={cell}>
                <select aria-label={`Status of ${b.id}`} value={b.status} onChange={(e) => update(b.id, e.target.value)} className="h-9 border border-line bg-white px-2 text-sm">
                  {BOOKING_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const EMPTY_PRODUCT = { name: '', category: '', price: '', stock: '', size: '', shortDescription: '', description: '', howToUse: '', ingredients: '', image: '' }

function ProductForm({ initial, onSave, onCancel }) {
  const { categories } = useCatalog()
  const [form, setForm] = useState({ ...EMPTY_PRODUCT, category: categories[0]?.id ?? '', ...Object.fromEntries(Object.entries(initial ?? {}).map(([k, v]) => [k, v ?? ''])) })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const body = { ...form, price: Number(form.price), stock: Number(form.stock) }
      delete body.id
      delete body.visual
      await onSave(body)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-4 border border-line bg-white p-5 md:grid-cols-4">
      <Field label="Name" value={form.name} onChange={set('name')} className="md:col-span-2" required />
      <Field as="select" label="Category" value={form.category} onChange={set('category')}>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.label}</option>
        ))}
      </Field>
      <Field label="Size" value={form.size} onChange={set('size')} placeholder="e.g. 50 ml" />
      <Field label="Price (₦)" type="number" min="1" step="1" value={form.price} onChange={set('price')} required />
      <Field label="Stock" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required />
      <Field label="Image URL" value={form.image} onChange={set('image')} placeholder="https://… or /images/…" className="md:col-span-2" hint="Upload images to your hosting/CDN, then paste the URL." />
      <Field label="Short description" value={form.shortDescription} onChange={set('shortDescription')} className="md:col-span-4" />
      <Field as="textarea" rows={3} label="Description" value={form.description} onChange={set('description')} className="md:col-span-4" />
      <Field as="textarea" rows={2} label="How to use" value={form.howToUse} onChange={set('howToUse')} className="md:col-span-2" />
      <Field as="textarea" rows={2} label="Ingredients" value={form.ingredients} onChange={set('ingredients')} className="md:col-span-2" />
      {error && <Notice tone="error" className="md:col-span-4">{error}</Notice>}
      <div className="flex gap-3 md:col-span-4">
        <button type="submit" disabled={busy} className={btnDark}>{busy ? 'Saving…' : 'Save product'}</button>
        <button type="button" onClick={onCancel} className={btnOutline}>Cancel</button>
      </div>
    </form>
  )
}

function Products({ call }) {
  const { categoryById } = useCatalog()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(null) // product id | 'new'
  useEffect(() => {
    call('/products').then((r) => setRows(r.products)).catch((e) => setError(e.message))
  }, [call])

  const patch = async (id, body) => {
    const { product } = await call(`/products/${id}`, { method: 'PATCH', body })
    setRows((rs) => rs.map((r) => (r.id === id ? product : r)))
  }
  const quick = (id, body) => patch(id, body).catch((e) => alert(e.message))

  if (error) return <Notice tone="error">{error}</Notice>
  if (!rows) return <p className="text-stone">Loading products…</p>
  return (
    <div className="space-y-6">
      {editing === 'new' ? (
        <ProductForm
          onCancel={() => setEditing(null)}
          onSave={async (body) => {
            const { product } = await call('/products', { method: 'POST', body })
            setRows((rs) => [...rs, product])
            setEditing(null)
          }}
        />
      ) : (
        <button type="button" className={btnDark} onClick={() => setEditing('new')}>+ Add product</button>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <thead className="text-[0.68rem] uppercase tracking-[0.16em] text-stone">
            <tr>
              {['Product', 'Price (₦)', 'Stock', 'Visible', 'Best seller', 'Sample', ''].map((h) => (
                <th key={h} className="border-b border-line px-3 py-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) =>
              editing === p.id ? (
                <tr key={p.id}>
                  <td colSpan={7} className="py-3">
                    <ProductForm
                      initial={p}
                      onCancel={() => setEditing(null)}
                      onSave={async (body) => {
                        await patch(p.id, body)
                        setEditing(null)
                      }}
                    />
                  </td>
                </tr>
              ) : (
                <tr key={p.id} className={p.active ? '' : 'opacity-60'}>
                  <td className={cell}>
                    <Link to={`/shop/${p.id}`} className="font-medium underline-offset-2 hover:underline">{p.name}</Link>
                    <span className="block text-xs text-stone">{categoryById[p.category]?.label}{p.size ? ` · ${p.size}` : ''}</span>
                  </td>
                  <td className={cell}>
                    <input
                      type="number"
                      min="1"
                      defaultValue={p.price}
                      aria-label={`Price of ${p.name}`}
                      onBlur={(e) => Number(e.target.value) !== p.price && quick(p.id, { price: Number(e.target.value) })}
                      className="h-9 w-28 border border-line px-2"
                    />
                  </td>
                  <td className={cell}>
                    <input
                      type="number"
                      min="0"
                      defaultValue={p.stock}
                      aria-label={`Stock of ${p.name}`}
                      onBlur={(e) => Number(e.target.value) !== p.stock && quick(p.id, { stock: Number(e.target.value) })}
                      className="h-9 w-20 border border-line px-2"
                    />
                  </td>
                  {['active', 'bestseller', 'placeholder'].map((k) => (
                    <td key={k} className={cell}>
                      <input type="checkbox" checked={Boolean(p[k])} onChange={(e) => quick(p.id, { [k]: e.target.checked })} aria-label={`${k} — ${p.name}`} className="size-5 accent-ink" />
                    </td>
                  ))}
                  <td className={cell}>
                    <button type="button" className={btnOutline} onClick={() => setEditing(p.id)}>Edit</button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-stone">Prices and stock save when you leave the field. Products marked “Sample” cannot be bought with live payment keys.</p>
    </div>
  )
}

function Subscribers({ call }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    call('/subscribers').then((r) => setRows(r.subscribers)).catch(() => setRows([]))
  }, [call])
  if (!rows) return <p className="text-stone">Loading…</p>
  if (!rows.length) return <p className="text-stone">No subscribers yet.</p>
  return (
    <ul className="divide-y divide-line border-y border-line text-sm">
      {rows.map((s) => (
        <li key={s.email} className="flex justify-between py-2.5">
          <span>{s.email}</span>
          <span className="text-stone">{fmt(s.createdAt)}</span>
        </li>
      ))}
    </ul>
  )
}

const TABS = { orders: ['Orders', Orders], bookings: ['Appointments', Bookings], products: ['Products', Products], subscribers: ['Newsletter', Subscribers] }

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY))
  const [checking, setChecking] = useState(!token)
  const [tab, setTab] = useState('orders')
  const [nonce, setNonce] = useState(0)
  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY)
    if (token === DASHBOARD_SESSION) signOut()
    setToken(null)
  }, [token])
  const call = useAdminApi(token, logout)

  // Already signed in to the dashboard? No token needed.
  useEffect(() => {
    if (!checking) return
    getSession()
      .then((s) => s && setToken((t) => t ?? DASHBOARD_SESSION))
      .catch(() => {}) // server unreachable: the form below reports it
      .finally(() => setChecking(false))
  }, [checking])

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'robots'
      document.head.appendChild(meta)
    }
    meta.content = 'noindex, nofollow'
    document.title = 'Admin | Premium Skin Aesthetics'
    return () => meta.remove()
  }, [])

  if (checking) return <div className="min-h-svh bg-mist" aria-busy="true" />
  if (!token) return <Login onLogin={setToken} />
  const [, Panel] = TABS[tab]

  return (
    <div className="min-h-svh bg-mist">
      <header className="border-b border-line bg-white">
        <div className="container-luxe flex h-16 items-center justify-between gap-4">
          <Link to="/" className="h-11">
            <Logo withWordmark />
          </Link>
          <div className="flex gap-2">
            <button type="button" className={btnOutline} onClick={() => setNonce((n) => n + 1)}>
              <RefreshCw className="size-3.5" /> Refresh
            </button>
            <button type="button" className={btnOutline} onClick={logout}>
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="container-luxe py-8">
        <nav className="flex gap-2 overflow-x-auto border-b border-line" aria-label="Admin sections">
          {Object.entries(TABS).map(([id, [label]]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`-mb-px border-b-2 px-4 py-3 text-sm font-semibold ${tab === id ? 'border-ink text-ink' : 'border-transparent text-stone hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-6 border border-line bg-white p-4 md:p-6">
          <Panel key={`${tab}-${nonce}`} call={call} />
        </div>
      </div>
    </div>
  )
}
