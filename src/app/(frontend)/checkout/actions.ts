'use server'

import { headers } from 'next/headers'

import {
  OrderError,
  placeCodOrder,
  placeZiinaOrder,
  retryZiinaPayment,
  type CartLineInput,
  type CustomerInput,
} from '@/lib/orders'
import { getPayloadClient, getStore } from '@/lib/store'
import type { Order } from '@/payload-types'

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; accessToken: string; redirectUrl?: string }
  | { ok: false; error: string }

// Links in emails and the return address given to Ziina come from the store's configured domain,
// never from request headers, so a spoofed Host cannot point customers elsewhere.
// Local dev falls back to localhost.
const siteUrlFor = async (domain?: string) => {
  const host = (await headers()).get('host') ?? ''
  const isLocal = /^([a-z0-9-]+\.)?localhost(:\d+)?$/i.test(host)
  return domain ? `https://${domain}` : isLocal ? `http://${host}` : undefined
}

export async function placeOrder(
  lines: CartLineInput[],
  customer: CustomerInput,
  method: 'cod' | 'ziina' = 'cod',
): Promise<PlaceOrderResult> {
  const store = await getStore()
  if (!store) return { ok: false, error: 'Store not found' }

  try {
    const siteUrl = await siteUrlFor(store.domains?.[0]?.domain)
    const payload = await getPayloadClient()
    if (method === 'ziina') {
      if (!siteUrl) throw new OrderError('Card payments are not available for this store')
      const { order, redirectUrl } = await placeZiinaOrder({ payload, tenant: store, lines, customer, siteUrl })
      return { ok: true, orderNumber: order.orderNumber, accessToken: order.accessToken, redirectUrl }
    }
    const order = await placeCodOrder({ payload, tenant: store, lines, customer, siteUrl })
    return { ok: true, orderNumber: order.orderNumber, accessToken: order.accessToken }
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message }
    console.error('placeOrder failed', error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}

// "Try again" on the order page after a declined or abandoned card payment.
export async function retryPayment(orderNumber: string, accessToken: string): Promise<{ ok: true; redirectUrl: string } | { ok: false; error: string }> {
  const store = await getStore()
  if (!store) return { ok: false, error: 'Store not found' }
  try {
    const siteUrl = await siteUrlFor(store.domains?.[0]?.domain)
    if (!siteUrl) throw new OrderError('Card payments are not available for this store')
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'orders',
      where: {
        and: [{ orderNumber: { equals: orderNumber } }, { accessToken: { equals: accessToken } }, { tenant: { equals: store.id } }],
      },
      limit: 1,
      depth: 0,
    })
    const order = docs[0] as Order | undefined
    if (!order) throw new OrderError('Order not found')
    return { ok: true, redirectUrl: await retryZiinaPayment({ payload, tenant: store, order, siteUrl }) }
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message }
    console.error('retryPayment failed', error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}
