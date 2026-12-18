import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import AuthShell from './AuthShell'
import { PasswordInput } from './Login'
import Button from '../../components/ui/Button'
import { FormField } from '../../components/ui/Form'
import { beginPasswordRecovery, completePasswordReset } from '../../services/authService'

/** Admin accounts guard the whole store, so they need a little more than shop accounts. */
function adminPasswordProblem(pw) {
  if (pw.length < 10) return 'Use at least 10 characters.'
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) return 'Include both upper- and lowercase letters.'
  if (!/\d/.test(pw)) return 'Include at least one number.'
  if (/^\s|\s$/.test(pw)) return 'Remove spaces from the start and end.'
  return null
}

/** Arrive from the emailed link, choose a new password, then sign in again. */
export default function ResetPassword() {
  const navigate = useNavigate()
  const [link, setLink] = useState({ status: 'checking', error: null }) // checking | ready | invalid
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState(null)
  const [show, setShow] = useState({ password: false, confirm: false })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    beginPasswordRecovery()
      .then(() => active && setLink({ status: 'ready', error: null }))
      .catch((err) => active && setLink({ status: 'invalid', error: err.message }))
    return () => {
      active = false
    }
  }, [])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaveError(null)
    const errs = {}
    const problem = adminPasswordProblem(form.password)
    if (problem) errs.password = problem
    if (!form.confirm) errs.confirm = 'Enter the new password again.'
    else if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await completePasswordReset(form.password)
      navigate('/admin/login', { replace: true, state: { passwordReset: true } })
    } catch (err) {
      setSaveError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-stone hover:text-ink">
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>
      <h1 className="mt-8 font-serif text-[2rem] leading-tight">Choose a new password</h1>

      {link.status === 'checking' && (
        <p className="mt-2 text-[0.875rem] text-stone" role="status">
          Checking your reset link…
        </p>
      )}

      {link.status === 'invalid' && (
        <div className="mt-6">
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-[0.82rem] text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {link.error}
          </div>
          <Button to="/admin/forgot-password" className="mt-6 w-full">
            Request a new link
          </Button>
        </div>
      )}

      {link.status === 'ready' && (
        <>
          <p className="mt-2 text-[0.875rem] text-stone">Your new password replaces the old one straight away. You’ll then sign in with it.</p>
          {saveError && (
            <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-[0.82rem] text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {saveError}
            </div>
          )}
          <form onSubmit={submit} noValidate className="mt-7 space-y-5">
            <FormField label="New password" hint="At least 10 characters, with upper- and lowercase letters and a number." error={errors.password} required>
              <PasswordInput
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                show={show.password}
                onToggle={() => setShow((s) => ({ ...s, password: !s.password }))}
              />
            </FormField>
            <FormField label="Confirm new password" error={errors.confirm} required>
              <PasswordInput
                autoComplete="new-password"
                value={form.confirm}
                onChange={set('confirm')}
                show={show.confirm}
                onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))}
              />
            </FormField>
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              {busy ? 'Saving…' : 'Save new password'}
            </Button>
          </form>
        </>
      )}
    </AuthShell>
  )
}
