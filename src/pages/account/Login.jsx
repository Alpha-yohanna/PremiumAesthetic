import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useSeo from '../../hooks/useSeo'
import Button from '../../components/ui/Button'
import Field, { Notice } from '../../components/ui/Field'
import { useCustomerAuth } from '../../state/CustomerAuthContext'
import { AccountsUnavailable, AuthCard, EMAIL_RE, PasswordField, RedirectIfSignedIn } from './shared'

function LoginForm() {
  const { signIn, configured } = useCustomerAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Please enter a valid email address.'
    if (!form.password) errs.password = 'Please enter your password.'
    setErrors(errs)
    setError(null)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await signIn(form)
      navigate(location.state?.from ?? '/account', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthCard
      eyebrow="My account"
      title="Welcome back"
      lead="Sign in to view your orders, track deliveries and manage your details."
      footer={
        configured && (
          <>
            New to Premium Skin?{' '}
            <Link to="/account/register" state={location.state} className="font-semibold text-ink underline underline-offset-4">
              Create an account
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
          <Field label="Email address" type="email" autoComplete="email" inputMode="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <PasswordField value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
          <div className="-mt-2 text-right">
            <Link to="/account/forgot-password" className="text-sm font-semibold text-mint-ink underline-offset-4 hover:underline">
              Forgot your password?
            </Link>
          </div>
          <Button type="submit" variant="dark" disabled={busy} className="w-full">
            {busy ? 'Signing in…' : 'Sign In'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

export default function Login() {
  useSeo({ title: 'Sign In', description: 'Sign in to your Premium Skin Aesthetics account.' })
  return (
    <RedirectIfSignedIn>
      <LoginForm />
    </RedirectIfSignedIn>
  )
}
