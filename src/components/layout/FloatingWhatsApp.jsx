import { useEffect, useState } from 'react'
import { WhatsAppIcon } from '../ui/BrandIcons'
import { whatsappUrl, GENERAL_MESSAGE } from '../../lib/whatsapp'

/** Discreet floating WhatsApp shortcut; appears after a little scroll. */
export default function FloatingWhatsApp() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <a
      href={whatsappUrl(GENERAL_MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Premium Skin on WhatsApp (opens in a new tab)"
      className={`group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-3 rounded-full bg-ink py-2 pl-2 pr-2 text-white shadow-[0_12px_32px_-12px_rgba(23,27,25,0.55)] transition-[opacity,transform,padding] duration-500 ease-(--ease-luxe) hover:pr-5 md:right-6 md:bottom-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <span className="grid size-10 place-items-center rounded-full bg-turquoise text-ink md:size-11">
        <WhatsAppIcon className="size-5" />
      </span>
      <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-[0.65rem] font-semibold uppercase tracking-[0.2em] transition-[max-width] duration-500 ease-(--ease-luxe) group-hover:max-w-40 md:inline">
        Chat with us
      </span>
    </a>
  )
}
