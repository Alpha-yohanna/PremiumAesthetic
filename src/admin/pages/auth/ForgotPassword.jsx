import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, MailCheck } from 'lucide-react'
import AuthShell from './AuthShell'
import Button from '../../components/ui/Button'
import { FormField, Input } from '../../components/ui/Form'
import { useAdminAuth } from '../../state/AdminAuthContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function ForgotPassword() {
  const { requestPasswordReset } = useAdminAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) return setError('Enter the email address you sign in with.')
    setError(null)
    setBusy(true)
    try {
      await requestPasswordReset(email.trim())
      setSentTo(email.trim())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-stone hover:text-ink">
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>

      {sentTo ? (
        <div className="mt-8">
          <span className="grid size-12 place-items-center rounded-full bg-mint text-mint-ink">
            <MailCheck className="size-6" strokeWidth={1.6} />
          </span>
          <h1 className="mt-5 font-serif text-[2rem] leading-tight">Check your inbox</h1>
          <p className="mt-2 text-[0.875rem] text-stone" role="status">
            If an admin account exists for <strong className="text-ink">{sentTo}</strong>, you’ll receive a link to reset your password shortly.
          </p>
          <Button to="/admin/login" variant="secondary" className="mt-6 w-full">
            Return to sign in
          </Button>
        </div>
      ) : (
        <>
          <h1 className="mt-8 font-serif text-[2rem] leading-tight">Reset your password</h1>
          <p className="mt-2 text-[0.875rem] text-stone">Enter your admin email and we’ll send you a secure link to choose a new password.</p>
          <form onSubmit={submit} noValidate className="mt-7 space-y-5">
            <FormField label="Email address" error={error} required>
              <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@premiumskin.com" className="h-12" />
            </FormField>
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              Send reset link
            </Button>
          </form>
        </>
      )}
    </AuthShell>
  )
}
