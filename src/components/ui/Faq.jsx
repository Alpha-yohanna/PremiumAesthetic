import { Plus } from 'lucide-react'

/** Accessible accordion built on native <details>/<summary>. */
export default function Faq({ items }) {
  return (
    <div className="border-t border-line">
      {items.map(({ q, a }) => (
        <details key={q} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-serif text-xl text-ink transition-colors hover:text-mint-ink md:text-2xl [&::-webkit-details-marker]:hidden">
            {q}
            <Plus
              className="size-5 shrink-0 text-gold transition-transform duration-500 group-open:rotate-45"
              strokeWidth={1.25}
              aria-hidden="true"
            />
          </summary>
          <p className="max-w-2xl pb-7 leading-relaxed text-stone">{a}</p>
        </details>
      ))}
    </div>
  )
}
