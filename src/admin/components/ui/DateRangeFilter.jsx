import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Check } from 'lucide-react'
import { RANGE_PRESETS, fromInputDate, toInputDate } from '../../lib/dates'
import { formatDate } from '../../lib/format'
import Button from './Button'

/**
 * Segmented preset picker + custom range popover.
 * value: { preset: 'today'|'7d'|'30d'|'90d'|'custom', from?: 'YYYY-MM-DD', to?: 'YYYY-MM-DD' }
 */
export default function DateRangeFilter({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ from: value.from ?? toInputDate(Date.now() - 13 * 86_400_000), to: value.to ?? toInputDate(Date.now()) })
  const [error, setError] = useState(null)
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

  const apply = () => {
    if (!draft.from || !draft.to) return setError('Choose both dates.')
    if (fromInputDate(draft.from) > fromInputDate(draft.to)) return setError('The start date must be before the end date.')
    if (fromInputDate(draft.to) > Date.now()) return setError('The end date cannot be in the future.')
    setError(null)
    onChange({ preset: 'custom', ...draft })
    setOpen(false)
  }

  const customLabel = value.preset === 'custom' && value.from ? `${formatDate(fromInputDate(value.from))} – ${formatDate(fromInputDate(value.to))}` : 'Custom'

  return (
    <div ref={ref} className="relative">
      <div role="radiogroup" aria-label="Date range" className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-hairline bg-white p-1 no-scrollbar">
        {RANGE_PRESETS.map((p) => {
          const active = value.preset === p.id
          const isCustom = p.id === 'custom'
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-haspopup={isCustom ? 'dialog' : undefined}
              aria-expanded={isCustom ? open : undefined}
              onClick={() => (isCustom ? setOpen((o) => !o) : onChange({ preset: p.id }))}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[0.78rem] font-semibold transition-colors ${active ? 'bg-ink text-white shadow-sm' : 'text-stone hover:bg-sand hover:text-ink'}`}
            >
              {isCustom && <CalendarDays className="size-3.5" aria-hidden="true" />}
              {isCustom ? customLabel : p.label.replace('Last ', '')}
              {!isCustom && <span className="sr-only">{p.label}</span>}
            </button>
          )
        })}
      </div>

      {open && (
        <div role="dialog" aria-label="Custom date range" className="absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl border border-hairline bg-white p-4 shadow-[0_20px_50px_-15px_rgba(42,44,41,0.3)]">
          <p className="text-[0.85rem] font-semibold">Custom range</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-[0.75rem] font-semibold">
              From
              <input type="date" className="admin-input mt-1 px-2" value={draft.from} max={draft.to} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
            </label>
            <label className="text-[0.75rem] font-semibold">
              To
              <input type="date" className="admin-input mt-1 px-2" value={draft.to} min={draft.from} max={toInputDate(Date.now())} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
            </label>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-[0.75rem] font-medium text-danger">
              {error}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" icon={Check} onClick={apply}>
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
