'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { OrderTotals } from '@/components/cart/CartView'
import { useStore } from '@/components/StoreContext'
import { placeOrder } from './actions'

type Method = 'cod' | 'ziina'

export function CheckoutForm({ defaultCountry, methods }: { defaultCountry: string; methods: Record<Method, boolean> }) {
  const { items, ready, subtotal, clear } = useCart()
  const { money } = useStore()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  // Card first when offered: it confirms the order without a phone call.
  const [method, setMethod] = useState<Method>(methods.ziina ? 'ziina' : 'cod')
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
        method,
      )
      if (!result.ok) {
        setError(result.error)
        return
      }
      if (result.redirectUrl) {
        // Off to Ziina's payment page. The cart is kept until payment is confirmed on the order page.
        window.location.assign(result.redirectUrl)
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

        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-medium">Payment</legend>
          {methods.ziina && (
            <PaymentChoice
              value="ziina"
              selected={method}
              onSelect={setMethod}
              title="Pay by card"
              text="Card, Apple Pay or Google Pay on Ziina's secure page. Your order is confirmed straight away."
            />
          )}
          {methods.cod && (
            <PaymentChoice
              value="cod"
              selected={method}
              onSelect={setMethod}
              title="Cash on delivery"
              text="Pay in cash when your order arrives. We will call to confirm."
            />
          )}
        </fieldset>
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
        <OrderTotals subtotal={subtotal} withCodFee={method === 'cod'} />
        {error && (
          <p className="rounded-store bg-accent/10 px-3 py-2 text-sm text-accent" role="alert">
            {error}
          </p>
        )}
        <button className="btn w-full" type="submit" disabled={pending}>
          {pending ? (method === 'ziina' ? 'Taking you to payment…' : 'Placing order…') : method === 'ziina' ? 'Continue to payment' : 'Place order'}
        </button>
      </aside>
    </form>
  )
}

function PaymentChoice({
  value,
  selected,
  onSelect,
  title,
  text,
}: {
  value: Method
  selected: Method
  onSelect: (method: Method) => void
  title: string
  text: string
}) {
  const on = selected === value
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 rounded-store border p-4 ${on ? 'border-accent/50 bg-accent/5' : 'border-line'}`}
    >
      <input type="radio" name="paymentMethod" value={value} checked={on} onChange={() => onSelect(value)} className="sr-only" />
      <span aria-hidden className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-accent' : 'border-line'}`}>
        {on && <span className="size-2 rounded-full bg-accent" />}
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </label>
  )
}
