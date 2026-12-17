import { ShoppingBag } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import Button from '../components/ui/Button'
import SlimHeader from '../components/ui/SlimHeader'
import { CartLine, CartTotals, UnavailableItems } from '../components/cart/CartParts'
import { useCart } from '../state/CartContext'

export default function Cart() {
  useSeo({ title: 'Your Cart', description: 'Review the items in your Premium Skin Aesthetics cart.' })
  const { lines, count, loading } = useCart()

  return (
    <>
      <SlimHeader eyebrow="Shopping Cart" title={<>Your cart{count > 0 && <span className="font-sans text-2xl font-normal not-italic text-stone"> ({count})</span>}</>} />

      <section className="bg-cream pb-24 pt-10 md:pb-32">
        <div className="container-luxe">
          {loading ? (
            <div className="skeleton h-40" aria-busy="true" />
          ) : lines.length === 0 ? (
            <div className="mx-auto max-w-md py-16 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full border border-gold/50 text-mint-ink">
                <ShoppingBag className="size-6" strokeWidth={1.25} />
              </span>
              <p className="mt-6 font-serif text-3xl text-ink">Your cart is empty.</p>
              <p className="mt-3 text-stone">Explore our skincare shop to find your next essential.</p>
              <UnavailableItems />
              <Button to="/shop" variant="dark" className="mt-8">
                Shop Skincare
              </Button>
            </div>
          ) : (
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                <UnavailableItems />
                <ul className="divide-y divide-line border-y border-line">
                  {lines.map((line) => (
                    <CartLine key={line.id} line={line} />
                  ))}
                </ul>
                <Button to="/shop" variant="text" className="mt-8">
                  Continue Shopping
                </Button>
              </div>
              <aside className="lg:col-span-5" aria-labelledby="summary-title">
                <div className="border border-line bg-white p-6 md:p-8 lg:sticky lg:top-28">
                  <h2 id="summary-title" className="font-serif text-2xl text-ink">
                    Order summary
                  </h2>
                  <CartTotals className="mt-6" />
                  <Button to="/checkout" variant="dark" className="mt-7 w-full">
                    Proceed to Checkout
                  </Button>
                  <p className="mt-4 text-center text-xs text-stone">Delivery is calculated from your state at checkout.</p>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
