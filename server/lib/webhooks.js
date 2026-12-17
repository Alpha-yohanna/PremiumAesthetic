// ------------------------------------------------------------------
// Log of genuine payment webhooks (table webhook_events). For troubleshooting
// only: losing an entry must never stop a payment from being processed.
// ------------------------------------------------------------------
import { createHash } from 'node:crypto'
import { db } from './db/index.js'

/** @param {'processed'|'ignored'|'retry'} outcome */
export async function logWebhook(provider, raw, reference, outcome) {
  try {
    const event = JSON.parse(raw)
    await db.webhookEvents.record({
      provider,
      eventKey: createHash('sha256').update(raw).digest('hex'),
      eventType: event?.event ?? null,
      reference: reference || null,
      transactionId: event?.data?.id == null ? null : String(event.data.id),
      outcome,
    })
  } catch (err) {
    console.error(`[webhook] could not log a ${provider} event: ${err.message}`)
  }
}
