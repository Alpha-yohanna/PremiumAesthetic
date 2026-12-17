import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import Reveal from '../ui/Reveal'
import { api } from '../../lib/api'
import { EMAIL_RE } from '../../shared/validation'

export default function Newsletter() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ status: 'idle', message: '' })

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) {
      setState({ status: 'error', message: 'Please enter a valid email address.' })
      return
    }
    setState({ status: 'loading', message: '' })
    try {
      await api('/newsletter', { method: 'POST', body: { email } })
      setState({ status: 'done', message: 'Thank you — you’re on the list.' })
      setEmail('')
    } catch (err) {
      setState({
        status: 'error',
        message: err.unreachable ? 'Sign-ups are temporarily unavailable. Please try again later.' : err.message,
      })
    }
  }

  return (
    <section className="relative overflow-hidden bg-cream py-20 md:py-28" aria-labelledby="newsletter-title">
      <span aria-hidden="true" className="gold-rings left-1/2 top-1/2 size-[34rem] -translate-x-1/2 -translate-y-1/2 opacity-70" />
      <Reveal className="container-luxe relative max-w-2xl text-center">
        <p className="eyebrow justify-center text-mint-ink">The Premium Skin Letter</p>
        <h2 id="newsletter-title" className="display-md mt-5 text-ink">
          Skin notes, new arrivals &amp; <em className="italic text-mint-ink">private offers.</em>
        </h2>
        <p className="mx-auto mt-5 max-w-md text-stone">Occasional, considered emails. Unsubscribe at any time.</p>

        <form onSubmit={onSubmit} noValidate className="mx-auto mt-9 flex max-w-lg flex-col gap-3 sm:flex-row">
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            aria-invalid={state.status === 'error' ? 'true' : undefined}
            aria-describedby="newsletter-msg"
            className="field-input mt-0 flex-1"
          />
          <button
            type="submit"
            disabled={state.status === 'loading'}
            className="inline-flex h-[3.25rem] items-center justify-center gap-2 bg-ink px-7 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-turquoise hover:text-ink disabled:opacity-60"
          >
            {state.status === 'loading' ? 'Subscribing…' : 'Subscribe'}
            {state.status === 'done' ? <Check className="size-4" /> : <ArrowRight className="size-4" aria-hidden="true" />}
          </button>
        </form>
        <p
          id="newsletter-msg"
          role="status"
          aria-live="polite"
          className={`mt-4 min-h-6 text-sm ${state.status === 'error' ? 'text-danger' : 'text-mint-ink'}`}
        >
          {state.message}
        </p>
      </Reveal>
    </section>
  )
}
