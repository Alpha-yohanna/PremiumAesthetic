import Button from './Button'
import { WhatsAppIcon } from './BrandIcons'
import { whatsappUrl, treatmentMessage, CONSULTATION_MESSAGE } from '../../lib/whatsapp'

/**
 * Opens WhatsApp with a prefilled message.
 * - `treatment` → "I am interested in booking the {treatment} treatment…"
 * - `message`   → custom message
 * - neither     → consultation request
 */
export default function WhatsAppButton({
  treatment,
  message,
  children = 'Book a Consultation',
  showIcon = false,
  ...buttonProps
}) {
  const text = message ?? (treatment ? treatmentMessage(treatment) : CONSULTATION_MESSAGE)
  return (
    <Button
      href={whatsappUrl(text)}
      aria-label={treatment ? `Book ${treatment} on WhatsApp (opens in a new tab)` : undefined}
      {...buttonProps}
    >
      {showIcon && <WhatsAppIcon className="size-4" />}
      {children}
    </Button>
  )
}
