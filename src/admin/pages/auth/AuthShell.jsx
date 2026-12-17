import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import Logo from '../../../components/ui/Logo'
import { IMAGES } from '../../../config/images'

/** Split-screen frame shared by the admin sign-in and password-reset pages. */
export default function AuthShell({ children }) {
  const hero = IMAGES.serum
  return (
    <div className="admin-root grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <img src={hero.src} srcSet={hero.srcSet} sizes="50vw" alt="" className="absolute inset-0 size-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1f201e]/90 via-[#1f201e]/30 to-[#1f201e]/10" />
        <div className="gold-rings left-[-6rem] top-[-6rem] size-[22rem] opacity-60" aria-hidden="true" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link to="/" className="h-12 w-fit" aria-label="Back to the store">
            <Logo tone="light" withWordmark />
          </Link>
          <div className="max-w-md">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-champagne">Store administration</p>
            <p className="mt-4 font-serif text-[2.6rem] italic leading-[1.08]">Every order, product and payment — beautifully in hand.</p>
            <p className="mt-5 flex items-center gap-2 text-[0.82rem] text-white/75">
              <ShieldCheck className="size-4 text-champagne" /> Restricted area for authorised staff only.
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[25rem]">
          <Link to="/" className="mb-10 block h-12 w-fit lg:hidden" aria-label="Back to the store">
            <Logo withWordmark />
          </Link>
          {children}
        </div>
      </div>
    </div>
  )
}
