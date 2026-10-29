'use server'

import { headers } from 'next/headers'

import { OrderError, placeCodOrder, type CartLineInput, type CustomerInput } from '@/lib/orders'
import { getPayloadClient, getStore } from '@/lib/store'

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; accessToken: string }
  | { ok: false; error: string }

export async function placeOrder(lines: CartLineInput[], customer: CustomerInput): Promise<PlaceOrderResult> {
  const store = await getStore()
  if (!store) return { ok: false, error: 'Store not found' }

  try {
    // Email links come from the store's configured domain, never from request headers,
    // so a spoofed Host cannot point customers elsewhere. Local dev falls back to localhost.
    const domain = store.domains?.[0]?.domain
    const host = (await headers()).get('host') ?? ''
    const isLocal = /^([a-z0-9-]+\.)?localhost(:\d+)?$/i.test(host)
    const siteUrl = domain ? `https://${domain}` : isLocal ? `http://${host}` : undefined
    const order = await placeCodOrder({ payload: await getPayloadClient(), tenant: store, lines, customer, siteUrl })
    return { ok: true, orderNumber: order.orderNumber, accessToken: order.accessToken }
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message }
    console.error('placeOrder failed', error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}
