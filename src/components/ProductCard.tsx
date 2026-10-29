import Image from 'next/image'
import Link from 'next/link'

import { formatMoney } from '@/lib/money'
import { mediaOf } from '@/lib/media'
import type { Product, Tenant } from '@/payload-types'

export function ProductCard({ product, store }: { product: Product; store: Tenant }) {
  const image = mediaOf(product.images?.[0])
  const src = image?.sizes?.card?.url || image?.url
  const money = (amount: number) => formatMoney(amount, store.currency, store.locale ?? undefined)
  const onSale = typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price
  const soldOut = product.stock === 0

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-store bg-soft">
        {src ? (
          <Image
            src={src}
            alt={image?.alt ?? product.title}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center font-heading text-lg text-muted">
            {product.title}
          </div>
        )}
        {(onSale || soldOut) && (
          <span className="absolute left-3 top-3 rounded-store bg-bg px-2 py-1 text-xs font-medium">
            {soldOut ? 'Sold out' : 'Sale'}
          </span>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <h3 className="font-body text-sm font-medium">{product.title}</h3>
        <p className="text-sm">
          <span className={onSale ? 'text-accent' : ''}>{money(product.price)}</span>
          {onSale && <span className="ml-2 text-muted line-through">{money(product.compareAtPrice!)}</span>}
        </p>
      </div>
    </Link>
  )
}

export function ProductGrid({
  products,
  store,
  columns = '4',
}: {
  products: Product[]
  store: Tenant
  columns?: string | null
}) {
  const cols = { '2': 'lg:grid-cols-2', '3': 'lg:grid-cols-3', '4': 'lg:grid-cols-4' }[columns ?? '4'] ?? 'lg:grid-cols-4'
  if (!products.length) return <p className="py-12 text-center text-muted">No products yet.</p>
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 ${cols}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} store={store} />
      ))}
    </div>
  )
}
