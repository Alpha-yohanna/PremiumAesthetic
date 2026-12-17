import { createContext, use, useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { useCatalog } from './CatalogContext'
import { MAX_QTY_PER_ITEM, computeTotals } from '../shared/commerce'

const STORAGE_KEY = 'psa-cart-v1'
const CartContext = createContext(null)

// The cart stores only { id, qty }. Names and prices are always read from the
// current catalogue, so a stale cart can never show (or submit) old prices.
function readStorage() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((i) => typeof i?.id === 'string' && Number.isInteger(i.qty) && i.qty > 0) : []
  } catch {
    return []
  }
}

const clamp = (qty, max) => Math.max(0, Math.min(qty, max, MAX_QTY_PER_ITEM))

function reducer(items, action) {
  switch (action.type) {
    case 'add': {
      const existing = items.find((i) => i.id === action.id)
      if (existing) {
        return items.map((i) => (i.id === action.id ? { ...i, qty: clamp(i.qty + action.qty, action.max) } : i))
      }
      return [...items, { id: action.id, qty: clamp(action.qty, action.max) }].filter((i) => i.qty > 0)
    }
    case 'set':
      return items.map((i) => (i.id === action.id ? { ...i, qty: clamp(action.qty, action.max) } : i)).filter((i) => i.qty > 0)
    case 'remove':
      return items.filter((i) => i.id !== action.id)
    case 'clear':
      return []
    case 'replace':
      return action.items
    default:
      return items
  }
}

export function CartProvider({ children }) {
  const { byId, loading } = useCatalog()
  const [items, dispatch] = useReducer(reducer, undefined, readStorage)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [bump, setBump] = useState(0) // increments on add → header counter animation

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  // Keep multiple open tabs in sync.
  useEffect(() => {
    const onStorage = (e) => e.key === STORAGE_KEY && dispatch({ type: 'replace', items: readStorage() })
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const stockOf = useCallback((id) => byId[id]?.stock ?? MAX_QTY_PER_ITEM, [byId])

  const add = useCallback(
    (id, qty = 1, { openDrawer = true } = {}) => {
      dispatch({ type: 'add', id, qty, max: stockOf(id) })
      setBump((b) => b + 1)
      if (openDrawer) setDrawerOpen(true)
    },
    [stockOf],
  )
  const setQty = useCallback((id, qty) => dispatch({ type: 'set', id, qty, max: stockOf(id) }), [stockOf])
  const remove = useCallback((id) => dispatch({ type: 'remove', id }), [])
  const clear = useCallback(() => dispatch({ type: 'clear' }), [])
  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const value = useMemo(() => {
    // Lines for products that still exist in the catalogue.
    const lines = loading
      ? []
      : items
          .filter((i) => byId[i.id])
          .map((i) => {
            const product = byId[i.id]
            return { id: i.id, qty: i.qty, product, price: product.price, lineTotal: product.price * i.qty }
          })
    const unavailable = loading ? [] : items.filter((i) => !byId[i.id]).map((i) => i.id)
    const count = items.reduce((n, i) => n + i.qty, 0)
    return {
      items,
      lines,
      unavailable,
      count,
      loading,
      totals: (state) => computeTotals(lines, state),
      qtyOf: (id) => items.find((i) => i.id === id)?.qty ?? 0,
      add,
      setQty,
      remove,
      clear,
      bump,
      drawerOpen,
      openDrawer,
      closeDrawer,
    }
  }, [items, byId, loading, add, setQty, remove, clear, bump, drawerOpen, openDrawer, closeDrawer])

  return <CartContext value={value}>{children}</CartContext>
}

export function useCart() {
  return use(CartContext)
}
