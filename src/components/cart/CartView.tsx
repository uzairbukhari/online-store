'use client'

import Image from 'next/image'
import Link from 'next/link'

import { useStore } from '../StoreContext'
import { cartKey, useCart } from './CartProvider'

// withCodFee is false once the shopper chooses to pay by card, which carries no cash on delivery fee.
export function OrderTotals({ subtotal, withCodFee = true }: { subtotal: number; withCodFee?: boolean }) {
  const { money, shippingFee, codFee: storeCodFee, freeShippingThreshold } = useStore()
  const codFee = withCodFee ? storeCodFee : 0
  const shipping = freeShippingThreshold && subtotal >= freeShippingThreshold ? 0 : shippingFee
  const progress = freeShippingThreshold ? Math.min(1, subtotal / freeShippingThreshold) : 0
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt>Subtotal</dt>
        <dd>{money(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>Shipping</dt>
        <dd>{shipping ? money(shipping) : 'Free'}</dd>
      </div>
      {codFee > 0 && (
        <div className="flex justify-between">
          <dt>Cash on delivery fee</dt>
          <dd>{money(codFee)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
        <dt>Total</dt>
        <dd>{money(subtotal + shipping + codFee)}</dd>
      </div>
      {freeShippingThreshold && subtotal < freeShippingThreshold && (
        <div className="space-y-2 pt-2">
          <p className="text-xs text-muted">
            Add {money(freeShippingThreshold - subtotal)} more for free shipping
          </p>
          <div className="h-1.5 overflow-hidden rounded-full bg-fg/10">
            <div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: 'var(--btn-bg)' }} />
          </div>
        </div>
      )}
    </dl>
  )
}

export function CartView() {
  const { items, ready, subtotal, setQuantity, remove } = useCart()
  const { money } = useStore()

  if (!ready) return null

  if (!items.length) {
    return (
      <div className="surface mx-auto max-w-md rounded-store px-6 py-16 text-center">
        <p className="font-heading text-2xl">Your cart is empty</p>
        <p className="mt-2 text-muted">Find something you love.</p>
        <Link href="/products" className="btn mt-6">
          Continue shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <ul className="space-y-3">
        {items.map((item) => {
          const key = cartKey(item)
          return (
            <li key={key} className="surface flex gap-4 rounded-store p-3 sm:p-4">
              <div className="relative h-28 w-22 shrink-0 overflow-hidden rounded-store bg-soft">
                {item.image && <Image src={item.image} alt={item.title} fill sizes="88px" className="object-cover" />}
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/products/${item.slug}`} className="font-medium">
                      {item.title}
                    </Link>
                    <p className="text-sm text-muted">{[item.size, item.color].filter(Boolean).join(' / ')}</p>
                  </div>
                  <p className="text-sm">{money(item.price * item.quantity)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <select
                    aria-label={`Quantity for ${item.title}`}
                    className="input w-20 py-2"
                    value={item.quantity}
                    onChange={(event) => setQuantity(key, Number(event.target.value))}
                  >
                    {Array.from({ length: 20 }, (_, index) => index + 1).map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => remove(key)} className="text-sm text-muted underline">
                    Remove
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <aside className="surface h-fit rounded-store p-6 lg:sticky lg:top-28">
        <OrderTotals subtotal={subtotal} />
        <Link href="/checkout" className="btn mt-6 w-full">
          Checkout
        </Link>
      </aside>
    </div>
  )
}
