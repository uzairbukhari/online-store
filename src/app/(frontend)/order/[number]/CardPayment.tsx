'use client'

import { useEffect, useState, useTransition } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { retryPayment } from '../../checkout/actions'

// The cart is kept while the shopper is on Ziina's page, and emptied once payment is confirmed.
export function ClearCartWhenPaid() {
  const { clear } = useCart()
  useEffect(() => clear(), [clear])
  return null
}

export function RetryPayment({ orderNumber, accessToken, children }: { orderNumber: string; accessToken: string; children: React.ReactNode }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const retry = () =>
    startTransition(async () => {
      setError(null)
      const result = await retryPayment(orderNumber, accessToken)
      if (result.ok) window.location.assign(result.redirectUrl)
      else setError(result.error)
    })

  return (
    <div className="mt-6 print:hidden">
      <button type="button" className="btn" onClick={retry} disabled={pending}>
        {pending ? 'Taking you to payment…' : children}
      </button>
      {error && (
        <p className="mt-3 text-sm text-accent" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
