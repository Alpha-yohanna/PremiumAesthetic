import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, Search, X } from 'lucide-react'

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gold-ink">{eyebrow}</p>}
        <h1 className="font-serif text-[1.75rem] leading-tight text-ink sm:text-[2rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[0.875rem] text-stone">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '', label }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="admin-input pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone hover:bg-sand hover:text-ink" aria-label="Clear search">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

/** Horizontal filter chips with counts, e.g. All · Pending (3) · Shipped (9). */
export function FilterTabs({ options, value, onChange, label = 'Filter' }) {
  return (
    <div role="tablist" aria-label={label} className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.8rem] font-semibold transition-colors ${active ? 'bg-ink text-white' : 'text-stone hover:bg-sand hover:text-ink'}`}
          >
            {o.label}
            {o.count != null && <span className={`rounded-full px-1.5 text-[0.7rem] tabular-nums ${active ? 'bg-white/15' : 'bg-sand text-stone'}`}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Toolbar row that sits at the top of a table card. */
export function Toolbar({ children, className = '' }) {
  return <div className={`flex flex-col gap-3 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between ${className}`}>{children}</div>
}

export function Avatar({ name, size = 'md', className = '' }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  // Stable warm tint per name.
  const tints = ['bg-champagne text-gold-ink', 'bg-mint text-mint-ink', 'bg-[#efe1dc] text-[#8a4a3c]', 'bg-[#e4e5f4] text-[#3f43a6]', 'bg-sand text-ink']
  const tint = tints[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % tints.length]
  const sz = size === 'lg' ? 'size-14 text-lg' : size === 'sm' ? 'size-7 text-[0.65rem]' : 'size-9 text-[0.75rem]'
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold ${tint} ${sz} ${className}`}>
      {initials}
    </span>
  )
}

/** Kebab menu for row actions. items: [{ label, icon, onClick, danger }] */
export function ActionMenu({ items, label = 'More actions' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div ref={ref} className="relative inline-block text-left" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="grid size-8 place-items-center rounded-lg text-stone transition-colors hover:bg-sand hover:text-ink"
      >
        <MoreHorizontal className="size-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-48 overflow-hidden rounded-xl border border-hairline bg-white py-1 shadow-[0_16px_40px_-12px_rgba(42,44,41,0.25)]">
          {items.filter(Boolean).map(({ label: l, icon: Icon, onClick, danger }) => (
            <button
              key={l}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onClick()
              }}
              className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[0.82rem] transition-colors ${danger ? 'text-danger hover:bg-danger/5' : 'text-ink hover:bg-ivory'}`}
            >
              {Icon && <Icon className="size-4 opacity-80" strokeWidth={1.8} />}
              {l}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Label/value rows for detail panels. */
export function DetailList({ items, className = '' }) {
  return (
    <dl className={`space-y-3 text-[0.85rem] ${className}`}>
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-stone">{k}</dt>
          <dd className="min-w-0 text-right font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
