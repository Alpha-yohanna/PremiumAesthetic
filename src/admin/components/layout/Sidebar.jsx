import { NavLink } from 'react-router-dom'
import { ChevronsLeft, LogOut } from 'lucide-react'
import Logo from '../../../components/ui/Logo'
import { NAV_ITEMS } from '../../config/navigation'
import { Avatar } from '../ui/Controls'

/**
 * Navigation column. On desktop it can collapse to an icon rail;
 * on mobile the same component renders inside an off-canvas drawer.
 */
export default function Sidebar({ collapsed = false, onToggleCollapse, onNavigate, onLogout, badges, admin, storeName, mobile = false }) {
  const compact = collapsed && !mobile
  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className={`flex h-[4.5rem] shrink-0 items-center border-b border-hairline ${compact ? 'justify-center px-2' : 'justify-between px-5'}`}>
        <NavLink to="/admin" onClick={onNavigate} className={`flex items-center ${compact ? 'h-10' : 'h-11'}`} aria-label={`${storeName} admin — dashboard`}>
          <Logo withWordmark={!compact} />
        </NavLink>
        {!compact && !mobile && (
          <button type="button" onClick={onToggleCollapse} className="hidden rounded-lg p-1.5 text-stone transition-colors hover:bg-sand hover:text-ink lg:block" aria-label="Collapse sidebar">
            <ChevronsLeft className="size-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Admin" className="admin-scroll flex-1 overflow-y-auto px-3 py-4">
        {!compact && <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-stone/80">Store management</p>}
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, badge }) => {
            const count = badge ? badges[badge] : 0
            return (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  title={compact ? label : undefined}
                  className={({ isActive }) =>
                    `group relative flex h-10 items-center gap-3 rounded-xl text-[0.85rem] font-medium transition-colors duration-200 ${compact ? 'justify-center px-0' : 'px-3'} ${
                      isActive ? 'bg-ink text-white shadow-[0_6px_16px_-8px_rgba(42,44,41,0.6)]' : 'text-stone hover:bg-sand hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`size-[1.15rem] shrink-0 ${isActive ? 'text-champagne' : ''}`} strokeWidth={1.7} aria-hidden="true" />
                      {!compact && <span className="flex-1 truncate">{label}</span>}
                      {count > 0 &&
                        (compact ? (
                          <span className="absolute right-2 top-2 size-2 rounded-full bg-gold ring-2 ring-white" aria-label={`${count} need attention`} />
                        ) : (
                          <span className={`rounded-full px-1.5 py-px text-[0.68rem] font-semibold tabular-nums ${isActive ? 'bg-white/15 text-white' : 'bg-champagne/70 text-gold-ink'}`}>
                            {count}
                            <span className="sr-only"> need attention</span>
                          </span>
                        ))}
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
          <li className="pt-2">
            <button
              type="button"
              onClick={onLogout}
              title={compact ? 'Logout' : undefined}
              className={`flex h-10 w-full items-center gap-3 rounded-xl text-[0.85rem] font-medium text-stone transition-colors hover:bg-danger/5 hover:text-danger ${compact ? 'justify-center' : 'px-3'}`}
            >
              <LogOut className="size-[1.15rem]" strokeWidth={1.7} aria-hidden="true" />
              {!compact && 'Logout'}
              {compact && <span className="sr-only">Logout</span>}
            </button>
          </li>
        </ul>
      </nav>

      {/* Profile */}
      <div className="shrink-0 border-t border-hairline p-3">
        <NavLink
          to="/admin/settings"
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-sand ${compact ? 'justify-center' : ''}`}
          title={compact ? admin.name : undefined}
        >
          <Avatar name={admin.name} />
          {!compact && (
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[0.82rem] font-semibold text-ink">{admin.name}</span>
              <span className="block truncate text-[0.72rem] text-stone">{admin.role} · {admin.email}</span>
            </span>
          )}
        </NavLink>
        {compact && (
          <button type="button" onClick={onToggleCollapse} className="mx-auto mt-2 hidden rounded-lg p-1.5 text-stone hover:bg-sand hover:text-ink lg:block" aria-label="Expand sidebar">
            <ChevronsLeft className="size-4 rotate-180" />
          </button>
        )}
      </div>
    </div>
  )
}
