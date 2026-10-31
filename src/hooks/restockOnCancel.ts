import { APIError, type CollectionBeforeChangeHook } from 'payload'

import { OrderError, reserveOrderItems, restockOrderItems } from '@/lib/orders'
import type { Order } from '@/payload-types'

// Keeps stock honest when an order is cancelled (units go back) or reopened (units are taken again).
export const restockOnCancel: CollectionBeforeChangeHook<Order> = async ({ data, originalDoc, operation, req }) => {
  if (operation !== 'update' || !originalDoc || !data.status || data.status === originalDoc.status) return data

  const wasCancelled = originalDoc.status === 'cancelled'
  const isCancelled = data.status === 'cancelled'

  if (isCancelled && !wasCancelled) {
    await restockOrderItems(req, originalDoc.items)
  } else if (wasCancelled && !isCancelled) {
    try {
      await reserveOrderItems(req, originalDoc.items)
    } catch (error) {
      if (error instanceof OrderError) throw new APIError(`Cannot reopen: ${error.message}`, 400, null, true)
      throw error
    }
  }
  return data
}
