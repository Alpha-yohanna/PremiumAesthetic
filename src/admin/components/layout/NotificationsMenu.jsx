import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, CheckCheck, PackageX, ShoppingBag } from 'lucide-react'
import { useAdminData } from '../../state/AdminDataContext'
import { buildNotifications } from '../../lib/selectors'
import { timeAgo } from '../../lib/format'

const ICON = { danger: [PackageX, 'bg-[#f8e9e6] text-[#9a3a2e]'], warning: [AlertTriangle, 'bg-[#fbf1df] text-[#8a5d12]'], info: [ShoppingBag, 'bg-[#eceefb] text-[#3f43a6]'] }

export default function NotificationsMenu() {
  const { data, actions } = useAdminData()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('unread')
  const ref = useRef(null)

  const all = useMemo(() => buildNotifications(data), [data])
  const read = useMemo(() => new Set(data.readNotifications), [data.readNotifications])
  const unread = all.filter((n) => !read.has(n.id))
  const list = (tab === 'unread' ? unread : all).slice(0, 30)

  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ''}`}
        className="relative grid size-10 place-items-center rounded-xl text-stone transition-colors hover:bg-sand hover:text-ink"
      >
        <Bell className="size-[1.2rem]" strokeWidth={1.7} />
        {unread.length > 0 && (
          <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[0.6rem] font-bold leading-4 text-white ring-2 ring-white">
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Notifications" className="fixed inset-x-3 top-[4.25rem] z-50 overflow-hidden rounded-2xl border border-hairline bg-white shadow-[0_24px_60px_-20px_rgba(42,44,41,0.35)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
            <p className="font-serif text-lg">Notifications</p>
            <button
              type="button"
              disabled={!unread.length}
              onClick={() => actions.markNotificationsRead(unread.map((n) => n.id))}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[0.75rem] font-semibold text-gold-ink hover:bg-sand disabled:opacity-40"
            >
              <CheckCheck className="size-3.5" /> Mark all read
            </button>
          </div>
          <div className="flex gap-1 px-3 pt-2" role="tablist" aria-label="Notification filter">
            {[
              ['unread', `Unread (${unread.length})`],
              ['all', 'All'],
            ].map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-full px-3 py-1 text-[0.75rem] font-semibold ${tab === id ? 'bg-ink text-white' : 'text-stone hover:bg-sand'}`}>
                {label}
              </button>
            ))}
          </div>
          <ul className="admin-scroll max-h-[min(26rem,60svh)] overflow-y-auto p-2">
            {list.length === 0 && <li className="px-4 py-10 text-center text-[0.82rem] text-stone">You’re all caught up.</li>}
            {list.map((n) => {
              const [Icon, cls] = ICON[n.tone]
              const isRead = read.has(n.id)
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      actions.markNotificationsRead([n.id])
                      setOpen(false)
                      navigate(n.to)
                    }}
                    className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-ivory"
                  >
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${cls}`}>
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[0.82rem] leading-snug ${isRead ? 'text-stone' : 'font-semibold text-ink'}`}>{n.title}</span>
                      <span className="mt-0.5 block text-[0.74rem] text-stone">{n.body}</span>
                      <span className="mt-1 block text-[0.68rem] text-stone/80">{timeAgo(n.at)}</span>
                    </span>
                    {!isRead && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" aria-label="Unread" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
