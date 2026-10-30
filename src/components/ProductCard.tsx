import Image from 'next/image'
import Link from 'next/link'

import { formatMoney } from '@/lib/money'
import { mediaOf } from '@/lib/media'
import type { Product, Tenant } from '@/payload-types'

export function ProductCard({ product, store }: { product: Product; store: Tenant }) {
  const image = mediaOf(product.images?.[0])
  const src = image?.sizes?.card?.url || image?.url
  const alt = mediaOf(product.images?.[1])
  const altSrc = alt?.sizes?.card?.url || alt?.url
  const money = (amount: number) => formatMoney(amount, store.currency, store.locale ?? undefined)
  const onSale = typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price
  const soldOut = product.stock === 0

  return (
    <Link href={`/products/${product.slug}`} className="card group block">
      <div className="card-media">
        {src ? (
          <>
            <Image
              src={src}
              alt={image?.alt ?? product.title}
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover"
            />
            {/* Second angle fades in on hover. */}
            {altSrc && (
              <Image src={altSrc} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="card-alt object-cover" />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center font-heading text-lg text-muted">
            {product.title}
          </div>
        )}
        {soldOut ? (
          <span className="surface absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider">
            Sold out
          </span>
        ) : (
          onSale && (
            <span className="badge-sale absolute left-3 top-3">
              -{Math.round((1 - product.price / product.compareAtPrice!) * 100)}%
            </span>
          )
        )}
        <span
          aria-hidden
          className="surface absolute bottom-3 right-3 flex size-10 translate-y-2 items-center justify-center rounded-full opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </span>
      </div>
      <div className="card-body mt-3 space-y-1">
        <h3 className="font-body text-sm font-medium tracking-normal transition group-hover:text-accent">{product.title}</h3>
        <p className="text-sm">
          <span className={onSale ? 'font-semibold text-accent' : 'font-medium'}>{money(product.price)}</span>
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
