import type { Payload } from 'payload'

import type { Order, Tenant } from '@/payload-types'
import { settleZiinaOrder } from './orders'
import { ziinaWebhookSecretFor } from './payments'
import { verifyHmacSha256Hex } from './secrets'

// Handles one webhook delivery and returns the HTTP status to answer with.
// The HMAC signature proves the call came from Ziina for this store. The payment status is then re-read
// from Ziina, so the body is only a pointer to the payment intent.
export const processZiinaWebhook = async ({
  payload,
  tenantId,
  body,
  signature,
}: {
  payload: Payload
  tenantId: number
  body: string
  signature: string | null
}): Promise<200 | 400 | 401 | 404 | 500> => {
  if (!Number.isInteger(tenantId)) return 404
  const tenant = (await payload
    .findByID({ collection: 'tenants', id: tenantId, depth: 0, overrideAccess: true })
    .catch(() => null)) as Tenant | null
  if (!tenant) return 404

  const secret = await ziinaWebhookSecretFor(tenant).catch(() => null)
  if (!secret || !(await verifyHmacSha256Hex(secret, body, signature))) return 401

  let event: { event?: string; data?: { id?: string } }
  try {
    event = JSON.parse(body)
  } catch {
    return 400
  }
  const intentId = event.data?.id
  if (event.event !== 'payment_intent.status.updated' || !intentId) return 200

  const { docs } = await payload.find({
    collection: 'orders',
    where: { and: [{ ziinaPaymentIntentId: { equals: intentId } }, { tenant: { equals: tenant.id } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const order = docs[0] as Order | undefined
  // Unknown intent (another system's payment, or an attempt replaced by "Try again"): no retry wanted,
  // but leave a trace so a payment that completed on a replaced attempt can be reconciled by hand.
  if (!order) {
    payload.logger.warn({ msg: `Ziina webhook for unknown payment intent ${intentId} (store ${tenant.id})` })
    return 200
  }

  const domain = tenant.domains?.[0]?.domain
  try {
    await settleZiinaOrder(payload, tenant, order, domain ? `https://${domain}` : undefined)
  } catch (error) {
    payload.logger.error({ err: error, msg: `Ziina webhook failed for order ${order.orderNumber}` })
    // A server error makes Ziina retry the delivery.
    return 500
  }
  return 200
}
