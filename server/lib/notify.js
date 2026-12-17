// ------------------------------------------------------------------
// Customer / staff notifications.
//
// ⚠️ OUTSTANDING: no email or SMS provider has been chosen yet, so events
// are only logged. Plug a provider in here (e.g. Resend, Postmark,
// Mailgun, Termii) to send order confirmations and booking emails.
// ------------------------------------------------------------------
export function notify(event, payload) {
  const ref = payload?.reference ?? payload?.id
  console.log(`[notify] ${event} ${ref ?? ''} (no email provider configured — logged only)`)
}
