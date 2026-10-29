'use client'

import Image from 'next/image'
import Link from 'next/link'

import { useStore } from '../StoreContext'
import { cartKey, useCart } from './CartProvider'

export function OrderTotals({ subtotal }: { subtotal: number }) {
  const { money, shippingFee, codFee, freeShippingThreshold } = useStore()
  const shipping = freeShippingThreshold && subtotal >= freeShippingThreshold ? 0 : shippingFee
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
        <p className="pt-1 text-xs text-muted">Free shipping on orders over {money(freeShippingThreshold)}</p>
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
      <div className="py-20 text-center">
        <p className="text-muted">Your cart is empty.</p>
        <Link href="/products" className="btn mt-6">
          Continue shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((item) => {
          const key = cartKey(item)
          return (
            <li key={key} className="flex gap-4 py-5">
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
      <aside className="h-fit rounded-store bg-soft p-6">
        <OrderTotals subtotal={subtotal} />
        <Link href="/checkout" className="btn mt-6 w-full">
          Checkout
        </Link>
      </aside>
    </div>
  )
}
