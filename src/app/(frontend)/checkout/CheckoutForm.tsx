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
      <div className="surface mx-auto max-w-md rounded-store px-6 py-16 text-center">
        <p className="font-heading text-2xl">Your cart is empty</p>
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
      <div className="surface h-fit space-y-4 rounded-store p-5 sm:p-8">
        <h2 className="text-2xl">Delivery details</h2>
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

        <div className="flex items-start gap-4 rounded-store border border-accent/50 bg-accent/5 p-4">
          <span aria-hidden className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-accent">
            <span className="size-2 rounded-full bg-accent" />
          </span>
          <div>
          <p className="font-medium">Cash on delivery</p>
          <p className="text-sm text-muted">Pay in cash when your order arrives. We will call to confirm.</p>
          </div>
        </div>
      </div>

      <aside className="surface h-fit space-y-5 rounded-store p-6 lg:sticky lg:top-28">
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
