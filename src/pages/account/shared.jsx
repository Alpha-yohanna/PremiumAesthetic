import { useId, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Lock } from 'lucide-react'
import Logo from '../../components/ui/Logo'
import { Notice } from '../../components/ui/Field'
import { useCustomerAuth } from '../../state/CustomerAuthContext'

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function passwordProblem(pw) {
  if (pw.length < 8) return 'Use at least 8 characters.'
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Include at least one letter and one number.'
  return null
}

/** Centered card layout for sign-in / sign-up / reset pages. */
export function AuthCard({ eyebrow, title, lead, children, footer }) {
  return (
    <section className="relative overflow-hidden bg-mist pb-20 pt-28 md:pb-28 md:pt-36">
      <div className="gold-rings -right-24 top-24 size-[26rem] opacity-50" aria-hidden="true" />
      <div className="container-luxe relative">
        <div className="mx-auto w-full max-w-[28rem] border border-line bg-white p-7 shadow-[0_30px_80px_-40px_rgba(42,44,41,0.35)] sm:p-10">
          <div className="mb-7 h-14">
            <Logo />
          </div>
          <p className="eyebrow text-mint-ink">{eyebrow}</p>
          <h1 className="mt-3 font-serif text-[2.1rem] not-italic leading-tight text-ink">{title}</h1>
          {lead && <p className="mt-3 text-[0.98rem] text-stone">{lead}</p>}
          <div className="mt-8">{children}</div>
        </div>
        {footer && <div className="mx-auto mt-6 max-w-[28rem] text-center text-[0.95rem] text-stone">{footer}</div>}
        <p className="mx-auto mt-6 flex max-w-[28rem] items-center justify-center gap-2 text-[0.8rem] text-stone">
          <Lock className="size-3.5" /> Secured sign-in. We never share your details.
        </p>
      </div>
    </section>
  )
}

/** Labelled password input with show/hide, matching the site's Field styling. */
export function PasswordField({ label = 'Password', error, hint, autoComplete = 'current-password', ...props }) {
  const id = useId()
  const [show, setShow] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className="field-input pr-12"
          {...props}
        />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-1.5 top-[calc(50%+0.25rem)] grid size-10 -translate-y-1/2 place-items-center text-stone hover:text-ink">
          {show ? <EyeOff className="size-[1.1rem]" /> : <Eye className="size-[1.1rem]" />}
        </button>
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export function AccountsUnavailable() {
  return (
    <Notice tone="warn" title="Customer accounts are coming soon">
      Online accounts aren’t switched on yet. You can still shop as a guest and{' '}
      <Link to="/track-order" className="font-semibold text-ink underline underline-offset-2">
        track any order
      </Link>{' '}
      with your order reference and email.
    </Notice>
  )
}

/** Redirects signed-in customers away from guest-only pages (login/register). */
export function RedirectIfSignedIn({ children }) {
  const { isSignedIn, loading } = useCustomerAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-[80svh] bg-mist" aria-busy="true" />
  if (isSignedIn) return <Navigate to={location.state?.from ?? '/account'} replace />
  return children
}

/** Requires a signed-in customer; otherwise sends them to sign in and back. */
export function RequireCustomer({ children }) {
  const { isSignedIn, loading, configured } = useCustomerAuth()
  const location = useLocation()
  if (!configured) return <Navigate to="/account/login" replace />
  if (loading) return <div className="min-h-[80svh] bg-mist" aria-busy="true" />
  if (!isSignedIn) return <Navigate to="/account/login" replace state={{ from: location.pathname + location.search }} />
  return children
}
