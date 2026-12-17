import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Package, Search, ShoppingBag, User } from 'lucide-react'
import { useAdminData } from '../../state/AdminDataContext'
import { formatNaira } from '../../lib/format'

/** Topbar search across products, orders and customers (Ctrl/⌘ + K). */
export default function GlobalSearch() {
  const { data, customersById } = useAdminData()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef(null)
  const box = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
        setOpen(true)
      }
    }
    const onClick = (e) => !box.current?.contains(e.target) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [])

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (term.length < 2) return []
    const products = data.products
      .filter((p) => p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term))
      .slice(0, 4)
      .map((p) => ({ id: `p-${p.id}`, group: 'Products', icon: Package, title: p.name, meta: `${p.sku} · ${p.stock} in stock`, to: `/admin/products/${p.id}/edit` }))
    const orders = data.orders
      .filter((o) => o.id.toLowerCase().includes(term) || customersById[o.customerId]?.name.toLowerCase().includes(term))
      .slice(0, 4)
      .map((o) => ({ id: `o-${o.id}`, group: 'Orders', icon: ShoppingBag, title: o.id, meta: `${customersById[o.customerId]?.name ?? 'Customer'} · ${formatNaira(o.total)}`, to: `/admin/orders/${o.id}` }))
    const customers = data.customers
      .filter((c) => c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term) || c.phone.replace(/\s/g, '').includes(term.replace(/\s/g, '')))
      .slice(0, 4)
      .map((c) => ({ id: `c-${c.id}`, group: 'Customers', icon: User, title: c.name, meta: c.email, to: `/admin/customers/${c.id}` }))
    return [...products, ...orders, ...customers]
  }, [q, data, customersById])

  const go = (r) => {
    navigate(r.to)
    setOpen(false)
    setQ('')
    input.current?.blur()
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      go(results[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
      input.current?.blur()
    }
  }

  const showPanel = open && q.trim().length >= 2
  let lastGroup = null

  return (
    <div ref={box} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone" aria-hidden="true" />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls="global-search-results"
        aria-activedescendant={showPanel && results[active] ? `gs-${results[active].id}` : undefined}
        aria-label="Search products, orders and customers"
        placeholder="Search products, orders, customers…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="admin-input h-10 rounded-xl border-hairline bg-ivory pl-10 pr-14 [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-white px-1.5 py-0.5 font-sans text-[0.65rem] font-semibold text-stone sm:block">Ctrl K</kbd>

      {showPanel && (
        <div id="global-search-results" role="listbox" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[60svh] overflow-y-auto rounded-2xl border border-hairline bg-white py-2 shadow-[0_24px_60px_-20px_rgba(42,44,41,0.35)]">
          {results.length === 0 && <p className="px-4 py-6 text-center text-[0.82rem] text-stone">No matches for “{q.trim()}”.</p>}
          {results.map((r, i) => {
            const header = r.group !== lastGroup
            lastGroup = r.group
            const Icon = r.icon
            return (
              <div key={r.id}>
                {header && <p className="px-4 pb-1 pt-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-stone">{r.group}</p>}
                <div
                  id={`gs-${r.id}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(r)}
                  className={`mx-2 flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 ${i === active ? 'bg-ivory' : ''}`}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sand text-gold-ink">
                    <Icon className="size-4" strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[0.84rem] font-semibold text-ink">{r.title}</span>
                    <span className="block truncate text-[0.74rem] text-stone">{r.meta}</span>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
