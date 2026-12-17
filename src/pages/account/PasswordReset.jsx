import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useSeo from '../../hooks/useSeo'
import Button from '../../components/ui/Button'
import Field, { Notice } from '../../components/ui/Field'
import { useCustomerAuth } from '../../state/CustomerAuthContext'
import { supabase } from '../../lib/supabase'
import { AccountsUnavailable, AuthCard, EMAIL_RE, PasswordField, passwordProblem } from './shared'

/** Step 1: request a reset link by email. */
export function ForgotPassword() {
  useSeo({ title: 'Reset Password', description: 'Reset your Premium Skin Aesthetics account password.' })
  const { requestPasswordReset, configured } = useCustomerAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) return setError('Please enter a valid email address.')
    setError(null)
    setBusy(true)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard
      eyebrow="Password help"
      title="Reset your password"
      lead={sent ? null : 'Enter your account email and we’ll send you a secure link to choose a new password.'}
      footer={
        <Link to="/account/login" className="font-semibold text-ink underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      {!configured ? (
        <AccountsUnavailable />
      ) : sent ? (
        <Notice tone="success" title="Check your inbox">
          If an account exists for <strong>{email.trim()}</strong>, a reset link is on its way. The link expires after a short time.
        </Notice>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-5">
          <Field label="Email address" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <Button type="submit" variant="dark" disabled={busy} className="w-full">
            {busy ? 'Sending…' : 'Send Reset Link'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

/** Step 2: arrive from the email link (Supabase recovery session) and set a new password. */
export function ResetPassword() {
  useSeo({ title: 'Choose a New Password', description: 'Choose a new password for your account.' })
  const { updatePassword, configured, isSignedIn, loading } = useCustomerAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => event === 'PASSWORD_RECOVERY' && setRecovery(true))
    return () => data.subscription.unsubscribe()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    const pw = passwordProblem(form.password)
    if (pw) errs.password = pw
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await updatePassword(form.password)
      navigate('/account', { replace: true, state: { notice: 'Your password has been updated.' } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const ready = isSignedIn || recovery
  return (
    <AuthCard eyebrow="Password help" title="Choose a new password">
      {!configured ? (
        <AccountsUnavailable />
      ) : loading ? (
        <p className="text-stone">Checking your reset link…</p>
      ) : !ready ? (
        <Notice tone="error" title="This link is invalid or has expired">
          Please{' '}
          <Link to="/account/forgot-password" className="font-semibold underline">
            request a new reset link
          </Link>
          .
        </Notice>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-5">
          {error && <Notice tone="error">{error}</Notice>}
          <PasswordField label="New password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} hint="At least 8 characters, with a letter and a number." />
          <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} />
          <Button type="submit" variant="dark" disabled={busy} className="w-full">
            {busy ? 'Saving…' : 'Save New Password'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}
