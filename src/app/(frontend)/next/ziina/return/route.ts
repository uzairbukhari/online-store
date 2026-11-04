import { NextResponse, type NextRequest } from 'next/server'

import { settleZiinaOrder } from '@/lib/orders'
import { getPayloadClient, getStore } from '@/lib/store'
import type { Order } from '@/payload-types'

// Where Ziina sends the shopper after paying, cancelling or failing. The URL says nothing we trust:
// we ask Ziina for the real payment status, then show the order page.
export async function GET(request: NextRequest) {
  const number = request.nextUrl.searchParams.get('order') ?? ''
  const token = request.nextUrl.searchParams.get('t') ?? ''
  const result = request.nextUrl.searchParams.get('result') ?? ''

  const store = await getStore()
  if (!store || !number || !token) return NextResponse.redirect(new URL('/', request.url))

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [{ orderNumber: { equals: number } }, { accessToken: { equals: token } }, { tenant: { equals: store.id } }],
    },
    limit: 1,
    depth: 0,
  })
  const order = docs[0] as Order | undefined
  if (!order) return NextResponse.redirect(new URL('/', request.url))

  const domain = store.domains?.[0]?.domain
  const settled = await settleZiinaOrder(payload, store, order, domain ? `https://${domain}` : undefined).catch((error) => {
    payload.logger.error({ err: error, msg: `Ziina return check failed for ${order.orderNumber}` })
    return order
  })

  const target = new URL(`/order/${encodeURIComponent(number)}`, request.url)
  target.searchParams.set('t', token)
  if (settled.paymentStatus !== 'paid' && result) target.searchParams.set('payment', result === 'cancel' ? 'cancelled' : 'failed')
  return NextResponse.redirect(target)
}
