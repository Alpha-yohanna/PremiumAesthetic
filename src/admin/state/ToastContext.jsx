import { createContext, use, useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'

const ToastContext = createContext(null)

const ICONS = {
  success: [CheckCircle2, 'text-[#00876b]'],
  error: [XCircle, 'text-danger'],
  warning: [AlertTriangle, 'text-[#b07d22]'],
  info: [Info, 'text-ink'],
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id))
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const push = useCallback(
    (tone, title, description, { duration = 4200, action } = {}) => {
      const id = Math.random().toString(36).slice(2)
      setToasts((t) => [...t.slice(-3), { id, tone, title, description, action }])
      timers.current.set(id, setTimeout(() => dismiss(id), duration))
      return id
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (title, description, opts) => push('success', title, description, opts),
      error: (title, description, opts) => push('error', title, description, opts),
      warning: (title, description, opts) => push('warning', title, description, opts),
      info: (title, description, opts) => push('info', title, description, opts),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext value={api}>
      {children}
      <div aria-live="polite" aria-relevant="additions" className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6">
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const [Icon, color] = ICONS[t.tone]
            return (
              <m.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, transition: { duration: 0.18 } }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                role={t.tone === 'error' ? 'alert' : 'status'}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-white p-4 shadow-[0_12px_40px_-12px_rgba(42,44,41,0.28)]"
              >
                <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} strokeWidth={1.8} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-[0.8rem] leading-snug text-stone">{t.description}</p>}
                  {t.action && (
                    <button
                      type="button"
                      onClick={() => {
                        t.action.onClick()
                        dismiss(t.id)
                      }}
                      className="mt-2 text-xs font-semibold text-gold-ink underline-offset-2 hover:underline"
                    >
                      {t.action.label}
                    </button>
                  )}
                </div>
                <button type="button" onClick={() => dismiss(t.id)} className="-m-1 rounded-md p-1 text-stone hover:bg-mist hover:text-ink" aria-label="Dismiss notification">
                  <X className="size-4" />
                </button>
              </m.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext>
  )
}

export function useToast() {
  return use(ToastContext)
}
