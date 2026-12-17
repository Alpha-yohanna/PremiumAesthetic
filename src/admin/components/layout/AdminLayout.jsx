import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { ExternalLink, Menu, X } from 'lucide-react'
import Sidebar from './Sidebar'
import GlobalSearch from './GlobalSearch'
import NotificationsMenu from './NotificationsMenu'
import { ConfirmDialog } from '../ui/Modal'
import { Avatar } from '../ui/Controls'
import { useAdminAuth } from '../../state/AdminAuthContext'
import { useAdminData } from '../../state/AdminDataContext'
import { useToast } from '../../state/ToastContext'
import { stockStatus } from '../../lib/selectors'
import { STORAGE_KEYS, readJSON, writeJSON } from '../../services/storage'

export default function AdminLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { signOut } = useAdminAuth()
  const { data } = useAdminData()
  const toast = useToast()
  const [collapsed, setCollapsed] = useState(() => readJSON(STORAGE_KEYS.ui, {}).sidebarCollapsed ?? false)
  // The mobile drawer is open only for the route it was opened on.
  const [drawerPath, setDrawerPath] = useState(null)
  const drawerOpen = drawerPath === pathname
  const [confirmLogout, setConfirmLogout] = useState(false)

  useEffect(() => {
    writeJSON(STORAGE_KEYS.ui, { ...readJSON(STORAGE_KEYS.ui, {}), sidebarCollapsed: collapsed })
  }, [collapsed])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const esc = (e) => e.key === 'Escape' && setDrawerPath(null)
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  const badges = useMemo(
    () => ({
      pendingOrders: data.orders.filter((o) => o.status === 'pending').length,
      stockAlerts: data.products.filter((p) => p.status === 'active' && stockStatus(p) !== 'in_stock').length,
    }),
    [data.orders, data.products],
  )

  const logout = async () => {
    await signOut()
    toast.success('Signed out', 'You have been signed out of the admin dashboard.')
    navigate('/admin/login', { replace: true })
  }

  const sidebarProps = {
    badges,
    admin: data.settings.admin,
    storeName: data.settings.storeName,
    onLogout: () => setConfirmLogout(true),
  }

  return (
    <div className="admin-root min-h-svh">
      <a href="#admin-main" className="sr-only z-[100] rounded-lg bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 hidden border-r border-hairline bg-[#fdfbf7] transition-[width] duration-300 ease-(--ease-luxe) lg:block ${collapsed ? 'w-[4.75rem]' : 'w-[16.5rem]'}`}>
        <Sidebar {...sidebarProps} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <m.div className="absolute inset-0 bg-[#1f201e]/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawerPath(null)} aria-hidden="true" />
            <m.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="absolute inset-y-0 left-0 w-[min(18rem,86vw)] bg-[#fdfbf7] shadow-2xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <button type="button" onClick={() => setDrawerPath(null)} className="absolute right-3 top-5 z-10 rounded-lg p-1.5 text-stone hover:bg-sand" aria-label="Close navigation">
                <X className="size-5" />
              </button>
              <Sidebar {...sidebarProps} mobile onNavigate={() => setDrawerPath(null)} />
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      <div className={`flex min-h-svh flex-col transition-[padding] duration-300 ease-(--ease-luxe) ${collapsed ? 'lg:pl-[4.75rem]' : 'lg:pl-[16.5rem]'}`}>
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-white/85 backdrop-blur-md">
          <div className="flex h-[4.5rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setDrawerPath(pathname)} className="-ml-1 grid size-10 place-items-center rounded-xl text-ink hover:bg-sand lg:hidden" aria-label="Open navigation" aria-expanded={drawerOpen}>
              <Menu className="size-5" />
            </button>
            <div className="hidden flex-1 sm:block">
              <GlobalSearch />
            </div>
            <div className="flex flex-1 items-center justify-end gap-1.5 sm:flex-none sm:gap-2">
              <Link to="/" target="_blank" className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-[0.8rem] font-semibold text-stone transition-colors hover:bg-sand hover:text-ink md:inline-flex">
                View store <ExternalLink className="size-3.5" />
              </Link>
              <NotificationsMenu />
              <Link to="/admin/settings" className="ml-1 flex items-center gap-2 rounded-xl p-1 pr-1 transition-colors hover:bg-sand sm:pr-3" aria-label="Admin profile and settings">
                <Avatar name={data.settings.admin.name} size="sm" className="!size-8" />
                <span className="hidden text-left leading-tight xl:block">
                  <span className="block text-[0.8rem] font-semibold">{data.settings.admin.name.split(' ')[0]}</span>
                  <span className="block text-[0.68rem] text-stone">{data.settings.admin.role}</span>
                </span>
              </Link>
            </div>
          </div>
          <div className="px-4 pb-3 sm:hidden">
            <GlobalSearch />
          </div>
        </header>

        <main id="admin-main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8">
          <m.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="mx-auto w-full max-w-[90rem]">
            <Outlet />
          </m.div>
        </main>

        <footer className="px-4 pb-6 text-center text-[0.72rem] text-stone sm:px-8">
          {data.settings.storeName} Admin
        </footer>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false)
          logout()
        }}
        tone="neutral"
        title="Sign out?"
        message="You will need to sign in again to access the dashboard."
        confirmLabel="Sign out"
      />
    </div>
  )
}
