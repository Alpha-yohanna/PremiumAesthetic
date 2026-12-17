import { useId } from 'react'

/**
 * Labelled form control with hint + error wiring for screen readers.
 * `as` = 'input' | 'select' | 'textarea'.
 */
export default function Field({ label, error, hint, as: Control = 'input', optional = false, className = '', children, ...props }) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="ml-1.5 font-normal normal-case tracking-normal text-stone">(optional)</span>}
      </label>
      <Control
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`field-input ${Control === 'textarea' ? 'resize-y' : ''} ${Control === 'select' ? 'cursor-pointer' : ''}`}
        {...props}
      >
        {children}
      </Control>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Inline notice for errors / info / success. */
export function Notice({ tone = 'info', title, children, className = '' }) {
  const tones = {
    info: 'border-mint bg-aqua/60',
    warn: 'border-gold/60 bg-champagne/40',
    error: 'border-danger/40 bg-danger/5',
    success: 'border-turquoise bg-mint/50',
  }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`border px-5 py-4 text-[0.95rem] leading-relaxed ${tones[tone]} ${className}`}>
      {title && <p className="font-semibold text-ink">{title}</p>}
      <div className={title ? 'mt-1 text-stone' : 'text-ink'}>{children}</div>
    </div>
  )
}
