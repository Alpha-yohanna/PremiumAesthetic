import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react'
import { formatPercent } from '../../lib/format'

/**
 * KPI tile. `change` is a % vs the previous period; `invert` flips the
 * good/bad colouring for metrics where down is good.
 */
export default function StatCard({ label, value, icon: Icon, change, changeLabel, hint, to, tone = 'default', invert = false }) {
  const up = change > 0
  const good = invert ? !up : up
  const Arrow = up ? ArrowUpRight : ArrowDownRight
  const accent = {
    default: 'bg-champagne/50 text-gold-ink',
    warning: 'bg-[#fbf1df] text-[#8a5d12]',
    danger: 'bg-[#f8e9e6] text-[#9a3a2e]',
    success: 'bg-[#e6f3ee] text-[#0b6b55]',
  }[tone]

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.78rem] font-semibold text-stone">{label}</p>
        {Icon && (
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${accent}`}>
            <Icon className="size-[1.1rem]" strokeWidth={1.7} aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2 font-serif text-[1.7rem] font-medium leading-none tracking-tight text-ink tabular-nums sm:text-[1.85rem]">{value}</p>
      <div className="mt-3 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem]">
        {change != null && Number.isFinite(change) && (
          <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold ${change === 0 ? 'bg-sand text-stone' : good ? 'bg-[#e6f3ee] text-[#0b6b55]' : 'bg-[#f8e9e6] text-[#9a3a2e]'}`}>
            {change !== 0 && <Arrow className="size-3.5" aria-hidden="true" />}
            {formatPercent(change, { signed: true })}
            <span className="sr-only">{up ? 'increase' : 'decrease'}</span>
          </span>
        )}
        {changeLabel && <span className="text-stone">{changeLabel}</span>}
        {hint && <span className="text-stone">{hint}</span>}
      </div>
    </>
  )

  const cls = 'admin-card group relative block p-5 transition-[box-shadow,border-color,transform] duration-300'
  if (to) {
    return (
      <Link to={to} className={`${cls} hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-[0_18px_40px_-20px_rgba(138,106,55,0.35)]`}>
        {body}
        <ChevronRight className="absolute bottom-5 right-5 size-4 text-stone opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
      </Link>
    )
  }
  return <div className={cls}>{body}</div>
}
