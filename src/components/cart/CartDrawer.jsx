import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { ShoppingBag, X } from 'lucide-react'
import Button from '../ui/Button'
import { CartLine, CartTotals, UnavailableItems } from './CartParts'
import { useCart } from '../../state/CartContext'

const EASE = [0.22, 1, 0.36, 1]

/** Slide-in mini cart. Opens on "Add to cart" and from the header icon. */
export default function CartDrawer() {
  const { drawerOpen, closeDrawer, lines, count } = useCart()
  const closeRef = useRef(null)
  const { pathname } = useLocation()

  // Close when the route changes.
  useEffect(() => {
    closeDrawer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const previouslyFocused = document.activeElement
    closeRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && closeDrawer()
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      previouslyFocused?.focus?.()
    }
  }, [drawerOpen, closeDrawer])

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-[60]">
          <m.button
            type="button"
            aria-label="Close cart"
            tabIndex={-1}
            onClick={closeDrawer}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          />
          <m.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-cream shadow-[-24px_0_60px_-30px_rgba(42,44,41,0.45)]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <header className="flex items-center justify-between border-b border-line px-5 py-4 md:px-7">
              <h2 id="cart-drawer-title" className="font-serif text-2xl text-ink">
                Your Cart <span className="font-sans text-base text-stone">({count})</span>
              </h2>
              <button ref={closeRef} type="button" onClick={closeDrawer} aria-label="Close cart" className="-mr-2 grid size-11 place-items-center text-ink">
                <X className="size-6" strokeWidth={1.25} />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <span className="grid size-16 place-items-center rounded-full border border-gold/50 text-mint-ink">
                  <ShoppingBag className="size-6" strokeWidth={1.25} />
                </span>
                <p className="mt-6 font-serif text-2xl text-ink">Your cart is empty.</p>
                <p className="mt-2 text-stone">Discover skincare chosen to complement your treatments.</p>
                <Button to="/shop" variant="dark" className="mt-8">
                  Shop Skincare
                </Button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 md:px-7">
                  <div className="pt-4">
                    <UnavailableItems />
                  </div>
                  <ul className="divide-y divide-line">
                    {lines.map((line) => (
                      <CartLine key={line.id} line={line} compact onNavigate={closeDrawer} />
                    ))}
                  </ul>
                </div>
                <footer className="border-t border-line bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 md:px-7">
                  <CartTotals />
                  <div className="mt-5 grid gap-3">
                    <Button to="/checkout" variant="dark" className="w-full">
                      Proceed to Checkout
                    </Button>
                    <div className="grid grid-cols-2 gap-3">
                      <Button to="/cart" variant="outline" size="sm" className="w-full">
                        View Cart
                      </Button>
                      <Button variant="outline" size="sm" className="w-full" onClick={closeDrawer}>
                        Keep Shopping
                      </Button>
                    </div>
                  </div>
                </footer>
              </>
            )}
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
