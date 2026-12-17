import { Minus, Plus } from 'lucide-react'

/** Accessible − qty + control with touch-friendly 44px targets. */
export default function QuantityStepper({ value, onChange, min = 1, max = 10, label = 'Quantity', size = 'md' }) {
  const h = size === 'sm' ? 'h-10' : 'h-12'
  const btn = `grid ${size === 'sm' ? 'w-10' : 'w-12'} place-items-center text-ink transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-35`
  return (
    <div className={`inline-flex ${h} items-stretch border border-line bg-white`} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Decrease ${label.toLowerCase()}`}>
        <Minus className="size-4" strokeWidth={1.5} />
      </button>
      <output className="grid min-w-10 place-items-center px-1 text-[0.95rem] font-semibold tabular-nums" aria-live="polite">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Increase ${label.toLowerCase()}`}>
        <Plus className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  )
}
