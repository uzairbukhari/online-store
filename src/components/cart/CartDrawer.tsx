'use client'

import Link from 'next/link'

import { useStore } from '../StoreContext'
import { Sheet, SheetHeader } from '../ui/Sheet'
import { CartLines, CartNotices, EmptyCart } from './CartLines'
import { useCart } from './CartProvider'
import { FreeShippingMeter, useFees } from './OrderTotals'

export function CartDrawer() {
  const { items, count, subtotal, isOpen, close, hasUnavailable } = useCart()
  const { money } = useStore()
  const { shipping } = useFees(subtotal, false)

  return (
    <Sheet open={isOpen} onClose={close} label="Cart">
      <SheetHeader
        onClose={close}
        title={
          <>
            Cart {count > 0 && <span className="num text-base text-muted">({count})</span>}
          </>
        }
      />
      {items.length > 0 && (
        <div className="border-b border-line px-5 py-4 empty:hidden">
          <FreeShippingMeter subtotal={subtotal} />
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
        <CartNotices />
        {items.length ? <CartLines onNavigate={close} /> : <EmptyCart onNavigate={close} />}
      </div>
      {items.length > 0 && (
        <div className="space-y-4 border-t border-line px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <div className="num space-y-1.5 text-sm">
            <p className="flex justify-between">
              <span className="text-muted">Shipping</span>
              <span>{shipping ? money(shipping) : 'Free'}</span>
            </p>
            <p className="flex items-baseline justify-between text-base font-semibold">
              <span>Subtotal</span>
              <span className="text-lg">{money(subtotal)}</span>
            </p>
          </div>
          {hasUnavailable && <p className="text-sm text-danger">Remove the unavailable items to check out.</p>}
          <CheckoutLink disabled={hasUnavailable} onNavigate={close} />
          <Link href="/cart" className="link mx-auto block w-fit py-1 text-sm" onClick={close}>
            View full cart
          </Link>
        </div>
      )}
    </Sheet>
  )
}

export function CheckoutLink({ disabled, onNavigate }: { disabled: boolean; onNavigate?: () => void }) {
  if (disabled) {
    return (
      <button type="button" className="btn w-full" disabled>
        Check out
      </button>
    )
  }
  return (
    <Link href="/checkout" className="btn w-full" onClick={onNavigate}>
      Check out
    </Link>
  )
}
