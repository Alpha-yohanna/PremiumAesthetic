import { Link } from 'react-router-dom'
import Logo from '../ui/Logo'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../ui/BrandIcons'
import { CONTACT_EMAIL, EXPLORE_LINKS, LEGAL_LINKS, NAV_LINKS, SITE, SOCIAL, WHATSAPP_DISPLAY } from '../../config/site'
import { CATEGORIES } from '../../data/services'
import { useCatalog } from '../../state/CatalogContext'
import { whatsappUrl, GENERAL_MESSAGE } from '../../lib/whatsapp'

const FOOTER_CATEGORIES = CATEGORIES.filter((c) => !['featured', 'consultation'].includes(c.id)).slice(0, 7)
const YEAR = new Date().getFullYear()

function ColumnTitle({ children }) {
  return <h2 className="mb-5 font-sans text-[0.7rem] font-semibold uppercase tracking-[0.26em] text-champagne">{children}</h2>
}

const linkCls = 'text-[0.95rem] text-white/70 transition-colors duration-300 hover:text-mint'
const ext = { target: '_blank', rel: 'noopener noreferrer' }

export default function Footer() {
  const { categories } = useCatalog()
  const socials = [
    { ...SOCIAL.instagram, Icon: InstagramIcon },
    { ...SOCIAL.facebook, Icon: FacebookIcon },
    { ...SOCIAL.tiktok, Icon: TikTokIcon },
    { ...SOCIAL.whatsapp, Icon: WhatsAppIcon },
  ]

  return (
    <footer className="relative bg-ink pb-24 pt-20 text-white md:pb-12 md:pt-24">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-gold/70 to-transparent" />
      <div className="container-luxe">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-4">
            <Link to="/" className="inline-flex h-24 items-center" aria-label="Premium Skin Aesthetics — home">
              <Logo tone="light" />
            </Link>
            <p className="mt-6 max-w-sm text-[0.95rem] leading-relaxed text-white/65">{SITE.description}</p>
            <ul className="mt-7 flex gap-3" aria-label="Social media">
              {socials.map(({ label, url, Icon }) => (
                <li key={label}>
                  <a
                    href={url}
                    {...ext}
                    aria-label={`${label} (opens in a new tab)`}
                    className="grid size-11 place-items-center rounded-full border border-white/15 text-white/80 transition-colors duration-300 hover:border-mint hover:bg-mint hover:text-ink"
                  >
                    <Icon className="size-[1.1rem]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" className="lg:col-span-2">
            <ColumnTitle>Explore</ColumnTitle>
            <ul className="space-y-2.5">
              {[...NAV_LINKS, ...EXPLORE_LINKS].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={linkCls}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-2">
            <ColumnTitle>Treatments</ColumnTitle>
            <ul className="space-y-2.5">
              {FOOTER_CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link to={`/treatments?category=${c.id}`} className={linkCls}>
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <ColumnTitle>Shop</ColumnTitle>
            <ul className="space-y-2.5">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link to={`/shop?category=${c.id}`} className={linkCls}>
                    {c.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/cart" className={linkCls}>
                  Your Cart
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="space-y-4 text-[0.95rem]">
              <li>
                <span className="block text-[0.68rem] uppercase tracking-[0.2em] text-white/45">WhatsApp</span>
                <a href={whatsappUrl(GENERAL_MESSAGE)} {...ext} className={linkCls}>
                  {WHATSAPP_DISPLAY}
                </a>
              </li>
              {CONTACT_EMAIL && (
                <li>
                  <span className="block text-[0.68rem] uppercase tracking-[0.2em] text-white/45">Email</span>
                  <a href={`mailto:${CONTACT_EMAIL}`} className={linkCls}>
                    {CONTACT_EMAIL}
                  </a>
                </li>
              )}
              <li>
                <span className="block text-[0.68rem] uppercase tracking-[0.2em] text-white/45">Instagram</span>
                <a href={SOCIAL.instagram.url} {...ext} className={linkCls}>
                  {SOCIAL.instagram.handle}
                </a>
              </li>
              <li>
                <span className="block text-[0.68rem] uppercase tracking-[0.2em] text-white/45">Facebook</span>
                <a href={SOCIAL.facebook.url} {...ext} className={linkCls}>
                  {SOCIAL.facebook.handle}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-white/10 pt-8 text-sm text-white/50 md:flex-row md:items-center md:justify-between">
          <p>
            © {YEAR} {SITE.name}. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {LEGAL_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="transition-colors hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/admin" className="transition-colors hover:text-white">
                Admin Login
              </Link>
            </li>
          </ul>
        </div>
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-white/40">
          Treatment suitability is determined during consultation. Results vary by individual.
        </p>
      </div>
    </footer>
  )
}
