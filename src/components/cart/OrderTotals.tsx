'use client'

import { useStore } from '../StoreContext'

export const useFees = (subtotal: number, withCodFee: boolean) => {
  const { shippingFee, codFee: storeCodFee, freeShippingThreshold } = useStore()
  const codFee = withCodFee ? storeCodFee : 0
  const shipping = freeShippingThreshold && subtotal >= freeShippingThreshold ? 0 : shippingFee
  return { codFee, shipping, total: subtotal + shipping + codFee }
}

// How far the cart is from free shipping. Nothing when the store has no threshold or always ships free.
export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const { money, freeShippingThreshold, shippingFee } = useStore()
  if (!freeShippingThreshold || !shippingFee) return null
  const left = freeShippingThreshold - subtotal
  return (
    <div className="space-y-2" aria-live="polite">
      <p className="text-sm">
        {left > 0 ? (
          <>
            <strong className="num font-semibold">{money(left)}</strong> away from free shipping
          </>
        ) : (
          'Your order ships free'
        )}
      </p>
      <div className="h-1 overflow-hidden rounded-full bg-fg/10" aria-hidden>
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-500 ease-sheet"
          style={{ transform: `scaleX(${Math.min(1, Math.max(0, subtotal / freeShippingThreshold))})` }}
        />
      </div>
    </div>
  )
}

// withCodFee is false once the shopper chooses to pay by card, which carries no cash on delivery fee.
export function OrderTotals({ subtotal, withCodFee = true }: { subtotal: number; withCodFee?: boolean }) {
  const { money } = useStore()
  const { codFee, shipping, total } = useFees(subtotal, withCodFee)
  return (
    <dl className="num space-y-2.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">Subtotal</dt>
        <dd>{money(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">Shipping</dt>
        <dd>{shipping ? money(shipping) : 'Free'}</dd>
      </div>
      {codFee > 0 && (
        <div className="flex justify-between">
          <dt className="text-muted">Cash on delivery fee</dt>
          <dd>{money(codFee)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-line pt-3 text-base font-semibold">
        <dt>Total</dt>
        <dd className="text-lg">{money(total)}</dd>
      </div>
    </dl>
  )
}
