import { useDeferredValue, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { m } from 'framer-motion'
import { Search, X } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import PageHero from '../components/ui/PageHero'
import ProductCard, { ProductCardSkeleton } from '../components/shop/ProductCard'
import { Notice } from '../components/ui/Field'
import { useCatalog } from '../state/CatalogContext'
import { IMAGES } from '../config/images'

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name: A–Z' },
]

const SORTERS = {
  featured: (a, b) => Number(b.bestseller) - Number(a.bestseller) || Number(b.stock > 0) - Number(a.stock > 0),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
}

export default function Shop() {
  useSeo({
    title: 'Shop Skincare',
    description: 'Shop skincare from Premium Skin Aesthetics — cleansers, serums, moisturisers, sun protection and more, with delivery across Nigeria.',
    image: IMAGES.serum.src,
  })

  const { products, loading, categories, categoryById } = useCatalog()
  const [params, setParams] = useSearchParams()
  const category = categoryById[params.get('category')] ? params.get('category') : 'all'
  const sort = SORTERS[params.get('sort')] ? params.get('sort') : 'featured'
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const deferredQuery = useDeferredValue(query.trim().toLowerCase())

  const update = (next) => {
    if ('q' in next) setQuery(next.q)
    const merged = { category, sort, q: query, ...next }
    const clean = {}
    if (merged.category !== 'all') clean.category = merged.category
    if (merged.sort !== 'featured') clean.sort = merged.sort
    if (merged.q) clean.q = merged.q
    setParams(clean, { replace: true, preventScrollReset: true })
  }

  const results = useMemo(() => {
    if (!products) return []
    const words = deferredQuery.split(/\s+/).filter(Boolean)
    return products
      .filter((p) => category === 'all' || p.category === category)
      .filter((p) => {
        if (!words.length) return true
        const text = `${p.name} ${p.shortDescription ?? ''} ${categoryById[p.category]?.label ?? ''}`.toLowerCase()
        return words.every((w) => text.includes(w))
      })
      .sort(SORTERS[sort])
  }, [products, category, sort, deferredQuery, categoryById])

  const hasPlaceholders = products?.some((p) => p.placeholder)

  return (
    <>
      <PageHero
        eyebrow="The Skincare Shop"
        title={
          <>
            Skincare, <em className="text-mint-ink">curated</em> for you.
          </>
        }
        lead="Considered essentials to support your skin between treatments. Prices in Naira, delivered across Nigeria."
        image={IMAGES.serum}
      />

      <section className="bg-cream pb-24 md:pb-32">
        <div className="container-luxe">
          {hasPlaceholders && (
            <Notice tone="warn" title="Sample catalogue" className="mt-10">
              The products shown are placeholders used to preview the shop. The real product range, photography and prices
              will replace them before launch.
            </Notice>
          )}

          {/* Controls */}
          <div className="sticky top-[4.5rem] z-30 -mx-5 mt-8 border-b border-line bg-cream/95 px-5 py-4 backdrop-blur-md md:top-[5rem] md:-mx-10 md:px-10 xl:-mx-14 xl:px-14">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
              <div className="flex gap-3 lg:w-[26rem] lg:shrink-0">
                <label className="relative block flex-1">
                  <span className="sr-only">Search products</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => update({ q: e.target.value })}
                    placeholder="Search products"
                    className="field-input mt-0 h-12 min-h-0 pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => update({ q: '' })}
                      aria-label="Clear search"
                      className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-stone hover:text-ink"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </label>
                <label className="relative block w-40 shrink-0 sm:w-48">
                  <span className="sr-only">Sort products</span>
                  <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="field-input mt-0 h-12 min-h-0 cursor-pointer py-0 text-[0.95rem]">
                    {SORTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
                {[{ id: 'all', label: 'All Products' }, ...categories].map((c) => {
                  const active = c.id === category
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => update({ category: c.id })}
                      className={`h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-[0.82rem] font-medium transition-colors duration-300 ${
                        active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink/80 hover:border-turquoise hover:text-ink'
                      }`}
                    >
                      {c.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <p className="mt-8 text-sm text-stone" role="status" aria-live="polite">
            {loading
              ? 'Loading products…'
              : `${results.length} ${results.length === 1 ? 'product' : 'products'}${category !== 'all' ? ` in ${categoryById[category].label}` : ''}${deferredQuery ? ` matching “${deferredQuery}”` : ''}`}
          </p>

          {loading ? (
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <li key={i}>
                  <ProductCardSkeleton />
                </li>
              ))}
            </ul>
          ) : results.length === 0 ? (
            <div className="mt-10 border border-line bg-mist px-6 py-16 text-center">
              <p className="font-serif text-3xl text-ink">No products found.</p>
              <p className="mx-auto mt-3 max-w-md text-stone">Try a different search or category.</p>
              <button
                type="button"
                onClick={() => update({ q: '', category: 'all', sort: 'featured' })}
                className="mt-8 h-12 border border-ink/25 px-7 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-ink hover:bg-ink hover:text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
              {results.map((p, i) => (
                <m.li
                  key={p.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ProductCard product={p} priority={i < 4} />
                </m.li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  )
}
