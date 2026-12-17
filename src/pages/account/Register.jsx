import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import useSeo from '../../hooks/useSeo'
import Button from '../../components/ui/Button'
import Field, { Notice } from '../../components/ui/Field'
import { useCustomerAuth } from '../../state/CustomerAuthContext'
import { normalisePhone } from '../../shared/validation'
import { AccountsUnavailable, AuthCard, EMAIL_RE, PasswordField, RedirectIfSignedIn, passwordProblem } from './shared'

function RegisterForm() {
  const { signUp, configured } = useCustomerAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '', terms: false })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.fullName.trim().length < 2) errs.fullName = 'Please enter your full name.'
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Please enter a valid email address.'
    if (form.phone.trim() && !normalisePhone(form.phone)) errs.phone = 'Please enter a valid phone number, e.g. 0803 123 4567.'
    const pw = passwordProblem(form.password)
    if (pw) errs.password = pw
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.'
    if (!form.terms) errs.terms = 'Please accept the terms to continue.'
    setErrors(errs)
    setError(null)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const { needsConfirmation } = await signUp({ ...form, phone: form.phone.trim() ? normalisePhone(form.phone) : null })
      if (needsConfirmation) setSentTo(form.email.trim())
      else navigate(location.state?.from ?? '/account', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <AuthCard eyebrow="Almost there" title="Confirm your email">
        <div className="flex gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mint text-mint-ink">
            <MailCheck className="size-6" strokeWidth={1.5} />
          </span>
          <p className="text-stone" role="status">
            We’ve sent a confirmation link to <strong className="text-ink">{sentTo}</strong>. Open it to activate your account, then sign in.
          </p>
        </div>
        <Button to="/account/login" variant="dark" className="mt-8 w-full">
          Go to Sign In
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      eyebrow="Create account"
      title="Join Premium Skin"
      lead="Save your details for faster checkout and follow every order in one place."
      footer={
        configured && (
          <>
            Already have an account?{' '}
            <Link to="/account/login" state={location.state} className="font-semibold text-ink underline underline-offset-4">
              Sign in
            </Link>
          </>
        )
      }
    >
      {!configured ? (
        <AccountsUnavailable />
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-5">
          {error && <Notice tone="error">{error}</Notice>}
          <Field label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
          <Field label="Email address" type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} error={errors.email} />
          <Field label="Phone number" type="tel" autoComplete="tel" optional value={form.phone} onChange={set('phone')} error={errors.phone} hint="For delivery updates." />
          <PasswordField label="Password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters, with a letter and a number." />
          <PasswordField label="Confirm password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          <div>
            <label className="flex cursor-pointer items-start gap-3 text-[0.95rem] text-stone">
              <input type="checkbox" checked={form.terms} onChange={set('terms')} aria-invalid={errors.terms ? 'true' : undefined} className="mt-1 size-4 accent-ink" />
              <span>
                I agree to the{' '}
                <Link to="/terms" className="font-semibold text-ink underline underline-offset-2">
                  Terms
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" className="font-semibold text-ink underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errors.terms && (
              <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
                {errors.terms}
              </p>
            )}
          </div>
          <Button type="submit" variant="dark" disabled={busy} className="w-full">
            {busy ? 'Creating account…' : 'Create Account'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

export default function Register() {
  useSeo({ title: 'Create an Account', description: 'Create your Premium Skin Aesthetics account.' })
  return (
    <RedirectIfSignedIn>
      <RegisterForm />
    </RedirectIfSignedIn>
  )
}
