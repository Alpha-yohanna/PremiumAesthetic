import { SearchX } from 'lucide-react'

export default function EmptyState({ icon: Icon = SearchX, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center px-6 py-14 text-center ${className}`}>
      <span className="relative grid size-14 place-items-center rounded-full bg-sand text-gold-ink">
        <span className="absolute inset-[-6px] rounded-full border border-gold/25" aria-hidden="true" />
        <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <p className="mt-5 font-serif text-lg text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[0.85rem] text-stone">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
