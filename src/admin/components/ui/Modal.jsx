import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'
import Button from './Button'

const SIZES = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }

/**
 * Accessible dialog: focus moves in on open and returns on close, Tab is
 * trapped, Escape and backdrop click close it, page scroll is locked.
 */
export default function Modal({ open, onClose, title, description, size = 'md', children, footer, dismissable = true }) {
  const titleId = useId()
  const panel = useRef(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => {
      const first = panel.current?.querySelector('[data-autofocus], input:not([type=hidden]), select, textarea, button:not([data-close])')
      ;(first ?? panel.current)?.focus()
    }, 30)
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissable) {
        e.stopPropagation()
        closeRef.current()
      }
      if (e.key === 'Tab' && panel.current) {
        const nodes = [...panel.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        if (!nodes.length) return
        const first = nodes[0]
        const last = nodes.at(-1)
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, dismissable])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="admin-root fixed inset-0 z-[90] flex items-end justify-center !bg-transparent sm:items-center sm:p-6">
          <m.div
            className="absolute inset-0 bg-[#1f201e]/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={dismissable ? onClose : undefined}
            aria-hidden="true"
          />
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={`relative flex max-h-[92svh] w-full ${SIZES[size]} flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_30px_80px_-20px_rgba(31,32,30,0.45)] outline-none sm:rounded-2xl`}
          >
            <header className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 id={titleId} className="font-serif text-xl text-ink">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-[0.8rem] text-stone">{description}</p>}
              </div>
              {dismissable && (
                <button type="button" data-close onClick={onClose} className="-mr-1.5 rounded-lg p-1.5 text-stone transition-colors hover:bg-sand hover:text-ink" aria-label="Close dialog">
                  <X className="size-5" />
                </button>
              )}
            </header>
            <div className="admin-scroll flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && <footer className="flex flex-col-reverse gap-2 border-t border-hairline bg-ivory/60 px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">{footer}</footer>}
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Confirmation for destructive or irreversible actions. */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', tone = 'danger', loading = false }) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} data-autofocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full ${tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-champagne/60 text-gold-ink'}`}>
          <AlertTriangle className="size-5" strokeWidth={1.8} />
        </span>
        <div className="text-[0.875rem] leading-relaxed text-stone">{message}</div>
      </div>
    </Modal>
  )
}
