'use client'

import { CheckoutLink } from './CartDrawer'
import { CartLines, CartNotices, EmptyCart } from './CartLines'
import { useCart } from './CartProvider'
import { FreeShippingMeter, OrderTotals } from './OrderTotals'

export function CartView() {
  const { items, ready, subtotal, hasUnavailable } = useCart()

  if (!ready) return <CartSkeleton />
  if (!items.length) {
    return (
      <div>
        <CartNotices />
        <EmptyCart />
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
      <div>
        <CartNotices />
        <CartLines />
      </div>
      <aside className="surface h-fit space-y-6 rounded-store p-6 lg:sticky lg:top-28">
        <FreeShippingMeter subtotal={subtotal} />
        <OrderTotals subtotal={subtotal} />
        {hasUnavailable && <p className="text-sm text-danger">Remove the unavailable items to check out.</p>}
        <CheckoutLink disabled={hasUnavailable} />
      </aside>
    </div>
  )
}

export function CartSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16" aria-hidden>
      <div className="divide-y divide-line">
        {[0, 1].map((row) => (
          <div key={row} className="flex gap-4 py-5">
            <div className="skeleton h-28 w-[5.6rem]" />
            <div className="flex-1 space-y-3">
              <div className="skeleton h-4 w-1/2" />
              <div className="skeleton h-4 w-1/4" />
              <div className="skeleton mt-6 h-10 w-28" />
            </div>
          </div>
        ))}
      </div>
      <div className="skeleton h-64" />
    </div>
  )
}
