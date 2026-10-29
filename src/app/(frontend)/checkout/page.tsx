import type { Metadata } from 'next'

import { requireStore } from '@/lib/store'
import { CheckoutForm } from './CheckoutForm'

export const metadata: Metadata = { title: 'Checkout' }

const COUNTRY_BY_CURRENCY: Record<string, string> = {
  PKR: 'Pakistan',
  AED: 'United Arab Emirates',
  SAR: 'Saudi Arabia',
  GBP: 'United Kingdom',
  USD: 'United States',
}

export default async function CheckoutPage() {
  const store = await requireStore()
  return (
    <div className="container-store py-10">
      <h1 className="mb-8 text-4xl">Checkout</h1>
      {store.codEnabled ? (
        <CheckoutForm defaultCountry={COUNTRY_BY_CURRENCY[store.currency] ?? ''} />
      ) : (
        <p className="text-muted">Checkout is not available right now.</p>
      )}
    </div>
  )
}
