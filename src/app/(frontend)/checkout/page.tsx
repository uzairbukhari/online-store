import type { Metadata } from 'next'

import { ziinaReady } from '@/lib/payments'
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
    <div className="container-store py-8 sm:py-12">
      <h1 className="section-title mb-8 sm:mb-10">Checkout</h1>
      {store.codEnabled || ziinaReady(store) ? (
        <CheckoutForm
          defaultCountry={COUNTRY_BY_CURRENCY[store.currency] ?? ''}
          methods={{ cod: Boolean(store.codEnabled), ziina: ziinaReady(store) }}
        />
      ) : (
        <p className="text-muted">Checkout is not available right now.</p>
      )}
    </div>
  )
}
