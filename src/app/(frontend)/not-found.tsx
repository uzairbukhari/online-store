import Link from 'next/link'

import { ProductGrid } from '@/components/shop/ProductCard'
import { getProducts, getStore } from '@/lib/store'

export default async function NotFound() {
  const store = await getStore()
  if (!store) return null
  const { docs } = await getProducts({ tenantId: store.id, limit: 4 })
  return (
    <div className="container-store py-16 sm:py-24">
      <h1 className="section-title">We can&apos;t find that page</h1>
      <p className="mt-4 max-w-md text-muted">It may have moved, or the piece may have sold out for good.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/products" className="btn">
          Browse the shop
        </Link>
        <Link href="/" className="btn-outline">
          Go to the home page
        </Link>
      </div>
      {docs.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-8 text-2xl">New in</h2>
          <ProductGrid products={docs} store={store} />
        </section>
      )}
    </div>
  )
}
