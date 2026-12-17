import { createContext, use, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { PRODUCT_CATEGORIES, SEED_PRODUCTS } from '../shared/products'

const CatalogContext = createContext(null)

/**
 * Loads products from the API (admin-managed, authoritative prices & stock).
 * If no API is reachable (e.g. static hosting) it falls back to the bundled
 * catalogue so the shop still renders — checkout will then explain that
 * online payment is unavailable.
 */
export function CatalogProvider({ children }) {
  const [state, setState] = useState({ products: null, categories: PRODUCT_CATEGORIES, source: null, payments: null, booking: null })

  useEffect(() => {
    const ctrl = new AbortController()
    Promise.allSettled([api('/products', { signal: ctrl.signal }), api('/config', { signal: ctrl.signal }), api('/categories', { signal: ctrl.signal })]).then(
      ([productsRes, configRes, categoriesRes]) => {
        if (ctrl.signal.aborted) return
        const fromApi = productsRes.status === 'fulfilled'
        setState({
          products: fromApi ? productsRes.value.products : SEED_PRODUCTS.filter((p) => p.active),
          categories: categoriesRes.status === 'fulfilled' ? categoriesRes.value.categories : PRODUCT_CATEGORIES,
          source: fromApi ? 'api' : 'bundled',
          payments: configRes.status === 'fulfilled' ? configRes.value.payments : [],
          booking: configRes.status === 'fulfilled' ? configRes.value.booking : null,
        })
      },
    )
    return () => ctrl.abort()
  }, [])

  const value = useMemo(() => {
    const byId = Object.fromEntries((state.products ?? []).map((p) => [p.id, p]))
    return {
      ...state,
      loading: state.products === null,
      byId,
      categoryById: Object.fromEntries(state.categories.map((c) => [c.id, c])),
      apiAvailable: state.source === 'api',
      availablePayments: (state.payments ?? []).filter((p) => p.available),
    }
  }, [state])

  return <CatalogContext value={value}>{children}</CatalogContext>
}

export function useCatalog() {
  return use(CatalogContext)
}
