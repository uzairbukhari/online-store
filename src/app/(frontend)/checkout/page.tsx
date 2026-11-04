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
    <div className="container-store py-10">
      <ol className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted" aria-label="Checkout steps">
        <li>Cart</li>
        <li aria-hidden className="h-px w-8 bg-line" />
        <li className="text-accent" aria-current="step">
          Details
        </li>
        <li aria-hidden className="h-px w-8 bg-line" />
        <li>Confirmation</li>
      </ol>
      <h1 className="mb-8 text-4xl sm:text-6xl">Checkout</h1>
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
