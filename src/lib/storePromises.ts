import type { Tenant } from '@/payload-types'
import { formatMoney } from './money'
import { ziinaReady } from './payments'

// Only promises the store actually keeps: payment options and fees follow its settings.
export const trustPoints = (store: Tenant) => [
  ...(store.codEnabled ? [{ icon: 'cash', label: 'Cash on delivery' }] : []),
  ...(ziinaReady(store) ? [{ icon: 'shield', label: 'Secure card, Apple Pay and Google Pay' }] : []),
  { icon: 'truck', label: 'Nationwide delivery' },
  { icon: 'star', label: 'Checked before dispatch' },
]

export const deliveryFacts = (store: Tenant) => {
  const money = (amount: number) => formatMoney(amount, store.currency, store.locale ?? undefined)
  return [
    store.shippingFee ? `Delivery costs ${money(store.shippingFee)}.` : 'Delivery is free.',
    ...(store.shippingFee && store.freeShippingThreshold ? [`Orders of ${money(store.freeShippingThreshold)} or more ship free.`] : []),
    ...(store.codEnabled ? [store.codFee ? `Pay in cash at your door for a ${money(store.codFee)} fee.` : 'Pay in cash at your door, at no extra cost.'] : []),
    ...(ziinaReady(store) ? ['Or pay online by card, Apple Pay or Google Pay.'] : []),
  ]
}
