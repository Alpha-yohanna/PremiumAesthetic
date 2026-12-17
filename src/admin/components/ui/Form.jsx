import { cloneElement, useId } from 'react'

/**
 * Wraps a single control with label, hint and error, wiring the ARIA
 * attributes onto the child automatically.
 */
export function FormField({ label, hint, error, required, optional, className = '', children, labelAction }) {
  const id = useId()
  const describedBy = [hint && !error && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="admin-label">
            {label}
            {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
            {optional && <span className="ml-1 font-normal text-stone">(optional)</span>}
          </label>
          {labelAction}
        </div>
      )}
      {cloneElement(children, { id, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': describedBy, 'aria-required': required || undefined })}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.75rem] text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-[0.75rem] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export const Input = ({ className = '', ...props }) => <input className={`admin-input ${className}`} {...props} />
export const Textarea = ({ className = '', rows = 4, ...props }) => <textarea rows={rows} className={`admin-input resize-y ${className}`} {...props} />
export const Select = ({ className = '', children, ...props }) => (
  <select className={`admin-input ${className}`} {...props}>
    {children}
  </select>
)

/** Input with a fixed prefix such as ₦. */
export function PrefixInput({ prefix, className = '', ...props }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-0 grid w-9 place-items-center text-sm font-semibold text-stone">{prefix}</span>
      <input className={`admin-input pl-8 tabular-nums ${className}`} {...props} />
    </div>
  )
}

/** Accessible switch. */
export function Toggle({ checked, onChange, label, description, disabled, className = '' }) {
  const id = useId()
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      {(label || description) && (
        <div className="min-w-0">
          <label htmlFor={id} className="block cursor-pointer text-[0.85rem] font-semibold text-ink">
            {label}
          </label>
          {description && <p className="mt-0.5 text-[0.78rem] text-stone">{description}</p>}
        </div>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label ? undefined : 'Toggle'}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-50 ${checked ? 'bg-ink' : 'bg-[#d9d3c7]'}`}
      >
        <span className={`inline-block size-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  )
}

export function Checkbox({ label, className = '', ...props }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2.5 text-[0.85rem] text-ink ${className}`}>
      <input type="checkbox" className="size-4 cursor-pointer rounded border-line accent-ink" {...props} />
      {label}
    </label>
  )
}
