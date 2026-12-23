import type { Metadata } from 'next'

import { CartView } from '@/components/cart/CartView'
import { requireStore } from '@/lib/store'

export const metadata: Metadata = { title: 'Cart' }

export default async function CartPage() {
  await requireStore()
  return (
    <div className="container-store py-10">
      <h1 className="mb-8 section-title">Your cart</h1>
      <CartView />
    </div>
  )
}
