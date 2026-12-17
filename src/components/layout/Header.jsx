import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { LogOut, Menu, ShieldCheck, ShoppingBag, User, UserPlus, X } from 'lucide-react'
import Logo from '../ui/Logo'
import Button from '../ui/Button'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../ui/BrandIcons'
import { EXPLORE_LINKS, NAV_LINKS, SOCIAL } from '../../config/site'
import { useCart } from '../../state/CartContext'
import { useCustomerAuth } from '../../state/CustomerAuthContext'

const EASE = [0.22, 1, 0.36, 1]

function CartButton() {
  const { count, bump, openDrawer } = useCart()
  return (
    <button
      type="button"
      onClick={openDrawer}
      aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
      className="relative grid size-11 place-items-center text-ink transition-colors hover:text-mint-ink"
    >
      <ShoppingBag className="size-[1.4rem]" strokeWidth={1.4} />
      {count > 0 && (
        <span
          key={bump}
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 grid min-w-5 animate-[cartBump_0.5s_var(--ease-luxe)] place-items-center rounded-full bg-gold px-1 text-[0.65rem] font-bold leading-5 text-white motion-reduce:animate-none"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}

const menuAccountLink = 'flex min-h-12 items-center gap-3 border border-line bg-white px-4 text-[0.95rem] font-semibold text-ink transition-colors hover:border-turquoise'

export default function Header() {
  const { isSignedIn, signOut } = useCustomerAuth()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  // The menu is "open" only for the route it was opened on, so navigating closes it.
  const [openOnPath, setOpenOnPath] = useState(null)
  const open = openOnPath === pathname
  const toggle = () => setOpenOnPath(open ? null : pathname)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpenOnPath(null)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,padding] duration-500 ease-(--ease-luxe) ${
        open
          ? 'bg-cream py-2.5' // no backdrop-filter while open: it would trap the fixed menu
          : scrolled
            ? 'bg-cream/95 py-2 shadow-[0_1px_0_0_var(--color-line)] backdrop-blur-md'
            : 'bg-cream py-3 md:py-4'
      }`}
    >
      <a href="#main" className="sr-only z-50 bg-ink px-4 py-2 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
        Skip to content
      </a>

      <div className="container-luxe flex items-center justify-between gap-4">
        <Link to="/" className="relative z-10 flex h-12 items-center md:h-14" aria-label="Premium Skin Aesthetics — home">
          <Logo withWordmark />
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-7 xl:gap-9">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  className="link-underline py-1 text-[0.74rem] font-semibold uppercase tracking-[0.18em] text-ink/80 transition-colors duration-300 hover:text-ink aria-[current=page]:text-mint-ink"
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="relative z-10 flex items-center gap-1 sm:gap-3">
          <div className="hidden sm:block">
            <Button to="/book" size="sm" variant="primary">
              Book Appointment
            </Button>
          </div>
          <Link to={isSignedIn ? '/account' : '/account/login'} aria-label={isSignedIn ? 'My account' : 'Sign in'} className="grid size-11 place-items-center text-ink transition-colors hover:text-mint-ink">
            <User className="size-[1.4rem]" strokeWidth={1.4} />
          </Link>
          <CartButton />
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="-mr-2 grid size-11 place-items-center text-ink lg:hidden"
          >
            {open ? <X className="size-6" strokeWidth={1.25} /> : <Menu className="size-6" strokeWidth={1.25} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="fixed inset-0 -z-0 flex flex-col overflow-y-auto bg-cream px-5 pb-10 pt-24 md:px-10 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <nav aria-label="Mobile">
              <ul className="border-t border-line">
                {NAV_LINKS.map((link, i) => (
                  <m.li
                    key={link.to}
                    className="border-b border-line"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: EASE, delay: 0.05 + i * 0.05 }}
                  >
                    <NavLink
                      to={link.to}
                      end={link.to === '/'}
                      className={({ isActive }) =>
                        `flex items-baseline justify-between py-4 font-serif text-[1.9rem] italic leading-none transition-colors ${
                          isActive ? 'text-mint-ink' : 'text-ink'
                        }`
                      }
                    >
                      {link.label}
                      <span className="font-sans text-[0.68rem] not-italic tracking-[0.2em] text-stone">0{i + 1}</span>
                    </NavLink>
                  </m.li>
                ))}
              </ul>
              <ul aria-label="Account" className="mt-6 grid grid-cols-2 gap-3">
                <li>
                  <Link to={isSignedIn ? '/account' : '/account/login'} className={menuAccountLink}>
                    <User className="size-4 shrink-0 text-gold" aria-hidden="true" /> {isSignedIn ? 'My Account' : 'Sign In'}
                  </Link>
                </li>
                <li>
                  {isSignedIn ? (
                    <button type="button" onClick={signOut} className={`${menuAccountLink} w-full`}>
                      <LogOut className="size-4 shrink-0 text-gold" aria-hidden="true" /> Sign Out
                    </button>
                  ) : (
                    <Link to="/account/register" className={menuAccountLink}>
                      <UserPlus className="size-4 shrink-0 text-gold" aria-hidden="true" /> Register
                    </Link>
                  )}
                </li>
                <li className="col-span-2">
                  <Link to="/admin" className={menuAccountLink}>
                    <ShieldCheck className="size-4 shrink-0 text-gold" aria-hidden="true" /> Admin Login
                  </Link>
                </li>
              </ul>
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-1">
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.to}>
                    <NavLink to={link.to} className="block py-2 text-[0.95rem] text-stone hover:text-ink">
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mt-10 flex flex-col gap-6">
              <Button to="/book" variant="dark" className="w-full">
                Book Appointment
              </Button>
              <div className="flex items-center gap-6 text-ink">
                <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer" aria-label="Instagram (opens in a new tab)">
                  <InstagramIcon />
                </a>
                <a href={SOCIAL.facebook.url} target="_blank" rel="noopener noreferrer" aria-label="Facebook (opens in a new tab)">
                  <FacebookIcon />
                </a>
                <a href={SOCIAL.tiktok.url} target="_blank" rel="noopener noreferrer" aria-label="TikTok (opens in a new tab)">
                  <TikTokIcon />
                </a>
                <a href={SOCIAL.whatsapp.url} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp (opens in a new tab)">
                  <WhatsAppIcon />
                </a>
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  )
}
