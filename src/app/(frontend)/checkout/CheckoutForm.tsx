'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { OrderTotals } from '@/components/cart/CartView'
import { useStore } from '@/components/StoreContext'
import { placeOrder } from './actions'

export function CheckoutForm({ defaultCountry }: { defaultCountry: string }) {
  const { items, ready, subtotal, clear } = useCart()
  const { money } = useStore()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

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

  const onSubmit = (form: FormData) => {
    setError(null)
    const field = (name: string) => String(form.get(name) ?? '')
    startTransition(async () => {
      const result = await placeOrder(
        items.map(({ productId, quantity, size, color }) => ({ productId, quantity, size, color })),
        {
          customerName: field('customerName'),
          phone: field('phone'),
          email: field('email'),
          address: field('address'),
          city: field('city'),
          country: field('country'),
          notes: field('notes'),
        },
      )
      if (!result.ok) {
        setError(result.error)
        return
      }
      clear()
      router.push(`/order/${result.orderNumber}?t=${result.accessToken}`)
    })
  }

  return (
    <form action={onSubmit} className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <h2 className="text-xl">Delivery details</h2>
        <input className="input" name="customerName" placeholder="Full name" autoComplete="name" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <input className="input" name="phone" type="tel" placeholder="Phone number" autoComplete="tel" required />
          <input className="input" name="email" type="email" placeholder="Email (optional)" autoComplete="email" />
        </div>
        <textarea className="input" name="address" rows={3} placeholder="Street address" autoComplete="street-address" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <input className="input" name="city" placeholder="City" autoComplete="address-level2" required />
          <input className="input" name="country" placeholder="Country" defaultValue={defaultCountry} autoComplete="country-name" required />
        </div>
        <textarea className="input" name="notes" rows={2} placeholder="Delivery notes (optional)" />

        <div className="rounded-store border border-fg p-4">
          <p className="font-medium">Cash on delivery</p>
          <p className="text-sm text-muted">Pay in cash when your order arrives. We will call to confirm.</p>
        </div>
      </div>

      <aside className="h-fit space-y-5 rounded-store bg-soft p-6">
        <h2 className="text-xl">Order summary</h2>
        <ul className="space-y-3 text-sm">
          {items.map((item) => (
            <li key={`${item.productId}-${item.size}-${item.color}`} className="flex justify-between gap-4">
              <span>
                {item.title} × {item.quantity}
                {(item.size || item.color) && (
                  <span className="block text-muted">{[item.size, item.color].filter(Boolean).join(' / ')}</span>
                )}
              </span>
              <span>{money(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={subtotal} />
        {error && (
          <p className="rounded-store bg-accent/10 px-3 py-2 text-sm text-accent" role="alert">
            {error}
          </p>
        )}
        <button className="btn w-full" type="submit" disabled={pending}>
          {pending ? 'Placing order…' : 'Place order'}
        </button>
      </aside>
    </form>
  )
}
