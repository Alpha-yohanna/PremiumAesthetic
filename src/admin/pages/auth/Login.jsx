import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import AuthShell from './AuthShell'
import Button from '../../components/ui/Button'
import { Checkbox, FormField, Input } from '../../components/ui/Form'
import { useAdminAuth } from '../../state/AdminAuthContext'
import { useToast } from '../../state/ToastContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Login() {
  const { signIn, isAuthenticated } = useAdminAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState(null)
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)

  const from = location.state?.from?.pathname?.startsWith('/admin') ? location.state.from.pathname + (location.state.from.search ?? '') : '/admin'
  if (isAuthenticated && !busy) return <Navigate to={from} replace />

  const validate = () => {
    const e = {}
    if (!form.email.trim()) e.email = 'Enter your email address.'
    else if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address, e.g. name@domain.com.'
    if (!form.password) e.password = 'Enter your password.'
    else if (form.password.length < 8) e.password = 'Passwords are at least 8 characters.'
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = async (e) => {
    e.preventDefault()
    setAuthError(null)
    if (!validate()) return
    setBusy(true)
    try {
      await signIn(form)
      toast.success('Welcome back', 'You are signed in to the admin dashboard.')
      navigate(from, { replace: true })
    } catch (err) {
      setAuthError(err.message)
      setBusy(false)
    }
  }

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  return (
    <AuthShell>
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-gold-ink">Admin portal</p>
      <h1 className="mt-2 font-serif text-[2.1rem] leading-tight">Sign in to your dashboard</h1>
      <p className="mt-2 text-[0.875rem] text-stone">Manage products, orders, payments and customers for your store.</p>

      {location.state?.passwordReset && !authError && (
        <div role="status" className="mt-6 flex items-start gap-2.5 rounded-xl border border-mint-ink/25 bg-mint px-4 py-3 text-[0.82rem] text-mint-ink">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          Your password has been reset. Sign in with your new password.
        </div>
      )}

      {authError && (
        <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-[0.82rem] text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {authError}
        </div>
      )}

      <form onSubmit={submit} noValidate className="mt-7 space-y-5">
        <FormField label="Email address" error={errors.email} required>
          <Input type="email" autoComplete="username" inputMode="email" placeholder="you@premiumskin.com" value={form.email} onChange={set('email')} className="h-12" />
        </FormField>
        <FormField
          label="Password"
          error={errors.password}
          required
          labelAction={
            <Link to="/admin/forgot-password" className="text-[0.75rem] font-semibold text-gold-ink underline-offset-2 hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput value={form.password} onChange={set('password')} show={showPw} onToggle={() => setShowPw((s) => !s)} />
        </FormField>
        <Checkbox label="Keep me signed in on this device" checked={form.remember} onChange={set('remember')} />
        <Button type="submit" size="lg" className="w-full" loading={busy} iconRight={busy ? undefined : ArrowRight}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-8 text-center text-[0.78rem] text-stone">
        Shopping with us?{' '}
        <Link to="/account/login" className="font-semibold text-ink underline-offset-2 hover:underline">
          Customer sign-in
        </Link>{' '}
        is separate.
      </p>
    </AuthShell>
  )
}

export function PasswordInput({ show, onToggle, autoComplete = 'current-password', ...props }) {
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} autoComplete={autoComplete} className="h-12 pr-12" {...props} />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-stone transition-colors hover:bg-sand hover:text-ink"
      >
        {show ? <EyeOff className="size-[1.1rem]" /> : <Eye className="size-[1.1rem]" />}
      </button>
    </div>
  )
}
