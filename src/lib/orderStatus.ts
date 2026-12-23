// How order and payment states read in the admin. Shared by lists, the order page, slips and the palette.

export const ORDER_STEPS = ['pending', 'confirmed', 'shipped', 'delivered'] as const
export type OrderStatus = (typeof ORDER_STEPS)[number] | 'cancelled'

export const ORDER_LABEL: Record<OrderStatus, string> = {
  pending: 'New',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const ORDER_TONE: Record<OrderStatus, string> = {
  pending: 'new',
  confirmed: 'info',
  shipped: 'warn',
  delivered: 'good',
  cancelled: 'muted',
}

export const NEXT_STEP: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: 'confirmed', label: 'Confirm order' },
  confirmed: { to: 'shipped', label: 'Mark as shipped' },
  shipped: { to: 'delivered', label: 'Mark as delivered' },
}

type Payment = { paymentMethod?: string | null; paymentStatus?: string | null }

const CARD_LABEL: Record<string, string> = {
  paid: 'Paid by card',
  awaiting_payment: 'Card payment pending',
  failed: 'Card payment failed',
  refunded: 'Card payment refunded',
}

export const paymentLabel = ({ paymentMethod, paymentStatus }: Payment) =>
  paymentMethod === 'ziina' ? (CARD_LABEL[paymentStatus ?? ''] ?? 'Card payment') : 'Cash on delivery'

// What the total line means to the person handing over the parcel.
export const totalLabel = ({ paymentMethod, paymentStatus }: Payment) => {
  if (paymentMethod !== 'ziina') return 'Collect on delivery'
  if (paymentStatus === 'paid') return 'Paid by card'
  if (paymentStatus === 'refunded') return 'Refunded'
  return 'Not paid yet'
}

// Card orders that were never paid need no phone call, so they stay out of the "to confirm" queue.
export const awaitingCard = ({ paymentMethod, paymentStatus }: Payment) =>
  paymentMethod === 'ziina' && (paymentStatus === 'awaiting_payment' || paymentStatus === 'failed')
