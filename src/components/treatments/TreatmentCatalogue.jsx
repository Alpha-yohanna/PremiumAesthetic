import { useDeferredValue, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { m } from 'framer-motion'
import { Search, X } from 'lucide-react'
import ServiceCard from '../ui/ServiceCard'
import WhatsAppButton from '../ui/WhatsAppButton'
import { CATEGORIES, CATEGORY_BY_ID, SERVICES, serviceTitle } from '../../data/services'
import { priceParts } from '../../lib/format'

const FILTERS = [{ id: 'all', label: 'All Treatments' }, ...CATEGORIES]

// Pre-computed lowercase haystack per service for fast, forgiving search.
const INDEX = SERVICES.map((s) => ({
  service: s,
  text: [
    serviceTitle(s),
    s.description,
    s.note,
    s.package,
    s.duration,
    priceParts(s.price).text,
    ...s.categories.map((c) => CATEGORY_BY_ID[c].label),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase(),
}))

function matches(text, query) {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word))
}

export default function TreatmentCatalogue() {
  const [params, setParams] = useSearchParams()
  const rawCategory = params.get('category')
  const category = rawCategory && CATEGORY_BY_ID[rawCategory] ? rawCategory : 'all'
  // Local state is the source of truth for the input (URL updates are async
  // and would drop fast keystrokes); the URL mirrors it for shareable links.
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const deferredQuery = useDeferredValue(query)

  const update = (next) => {
    if ('q' in next) setQuery(next.q)
    const merged = { category, q: query, ...next }
    const clean = {}
    if (merged.category && merged.category !== 'all') clean.category = merged.category
    if (merged.q) clean.q = merged.q
    setParams(clean, { replace: true, preventScrollReset: true })
  }

  const results = useMemo(
    () =>
      INDEX.filter(
        ({ service, text }) =>
          (category === 'all' || service.categories.includes(category)) &&
          (!deferredQuery || matches(text, deferredQuery)),
      ).map((r) => r.service),
    [category, deferredQuery],
  )

  // In "All" view, group by each service's primary category (first non-featured)
  // so every service appears exactly once.
  const groups = useMemo(() => {
    if (category !== 'all') return [{ id: category, items: results }]
    const order = CATEGORIES.filter((c) => c.id !== 'featured').map((c) => c.id)
    const byId = Object.fromEntries(order.map((id) => [id, []]))
    for (const s of results) {
      const primary = s.categories.find((c) => c !== 'featured') ?? s.categories[0]
      byId[primary].push(s)
    }
    return order.map((id) => ({ id, items: byId[id] })).filter((g) => g.items.length)
  }, [category, results])

  const activeIntro = category !== 'all' ? CATEGORY_BY_ID[category]?.intro : null

  return (
    <div>
      {/* Controls */}
      <div className="sticky top-[4.25rem] z-30 -mx-5 border-b border-line bg-white/95 px-5 py-4 backdrop-blur-md md:top-[4.5rem] md:-mx-10 md:px-10 xl:-mx-14 xl:px-14">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
          <label className="relative block lg:w-80 lg:shrink-0">
            <span className="sr-only">Search treatments</span>
            <Search className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-stone" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Search treatments, e.g. peel, laser, acne"
              className="h-11 w-full border-0 border-b border-ink/20 bg-transparent pl-7 pr-8 text-[0.95rem] text-ink placeholder:text-stone/70 focus:border-turquoise focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => update({ q: '' })}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 grid size-8 -translate-y-1/2 place-items-center text-stone hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </label>

          <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
            {FILTERS.map((f) => {
              const active = f.id === category
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ category: f.id })}
                  className={`h-9 shrink-0 whitespace-nowrap rounded-full border px-4 text-[0.72rem] font-medium tracking-wide transition-colors duration-300 ${
                    active
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white text-ink/75 hover:border-turquoise hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <p className="mt-8 text-sm text-stone" role="status" aria-live="polite">
        {results.length} {results.length === 1 ? 'treatment' : 'treatments'}
        {category !== 'all' && <> in {CATEGORY_BY_ID[category].label}</>}
        {deferredQuery && <> matching “{deferredQuery}”</>}
      </p>

      {activeIntro && (
        <p className="mt-6 max-w-3xl border-l border-gold pl-5 font-serif text-xl leading-relaxed text-ink md:text-2xl">
          {activeIntro}
        </p>
      )}

      {results.length === 0 ? (
        <div className="mt-12 border border-line bg-mist px-6 py-16 text-center">
          <p className="font-serif text-3xl text-ink">No treatments found.</p>
          <p className="mx-auto mt-3 max-w-md text-stone">
            Try a different search, or message us — we’ll help you find the right treatment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => update({ q: '', category: 'all' })}
              className="h-12 border border-ink/25 px-7 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-ink hover:bg-ink hover:text-white"
            >
              Reset Filters
            </button>
            <WhatsAppButton message="Hello Premium Skin, I would like help choosing a treatment. Kindly advise.">
              Ask on WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      ) : (
        <div className="mt-10 space-y-16">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`cat-${g.id}`}>
              {category === 'all' && (
                <div className="mb-7 flex items-end justify-between gap-6 border-b border-line pb-4">
                  <h2 id={`cat-${g.id}`} className="font-serif text-3xl text-ink md:text-4xl">
                    {CATEGORY_BY_ID[g.id].label}
                  </h2>
                  <span className="text-xs text-stone">{g.items.length}</span>
                </div>
              )}
              {category !== 'all' && <h2 id={`cat-${g.id}`} className="sr-only">{CATEGORY_BY_ID[g.id].label}</h2>}
              {category === 'all' && CATEGORY_BY_ID[g.id].intro && !deferredQuery && (
                <p className="-mt-2 mb-7 max-w-3xl text-[0.95rem] leading-relaxed text-stone">{CATEGORY_BY_ID[g.id].intro}</p>
              )}
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {g.items.map((s) => (
                  <m.li
                    key={s.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ServiceCard service={s} showImage />
                  </m.li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
