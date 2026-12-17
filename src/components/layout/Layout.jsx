import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { m } from 'framer-motion'
import Header from './Header'
import Footer from './Footer'
import FloatingWhatsApp from './FloatingWhatsApp'
import CartDrawer from '../cart/CartDrawer'

function ScrollManager() {
  const { pathname } = useLocation()
  useEffect(() => {
    // New page → top. Filter (query-string) changes keep the scroll position.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function Layout() {
  const { pathname } = useLocation()
  const bare = pathname.startsWith('/admin')
  return (
    <>
      <ScrollManager />
      {!bare && <Header />}
      <main id="main" tabIndex={-1} className="outline-none">
        {/* Gentle fade between pages */}
        <m.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          <Outlet />
        </m.div>
      </main>
      {!bare && <Footer />}
      {!bare && <FloatingWhatsApp />}
      <CartDrawer />
    </>
  )
}
