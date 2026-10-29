'use server'

import { OrderError, placeCodOrder, type CartLineInput, type CustomerInput } from '@/lib/orders'
import { getPayloadClient, getStore } from '@/lib/store'

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; accessToken: string }
  | { ok: false; error: string }

export async function placeOrder(lines: CartLineInput[], customer: CustomerInput): Promise<PlaceOrderResult> {
  const store = await getStore()
  if (!store) return { ok: false, error: 'Store not found' }

  try {
    const order = await placeCodOrder({ payload: await getPayloadClient(), tenant: store, lines, customer })
    return { ok: true, orderNumber: order.orderNumber, accessToken: order.accessToken }
  } catch (error) {
    if (error instanceof OrderError) return { ok: false, error: error.message }
    console.error('placeOrder failed', error)
    return { ok: false, error: 'Something went wrong. Please try again.' }
  }
}
