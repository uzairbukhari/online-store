import Image from 'next/image'
import Link from 'next/link'

import { mediaOf } from '@/lib/media'
import { presetOf } from '@/lib/theme'
import type { Product, Tenant } from '@/payload-types'
import { isOnSale, Price } from '../ui/Price'
import { QuickAdd } from './QuickAdd'

const LOW_STOCK = 3
const NEW_DAYS = 14
const MAX_SWATCHES = 4

const isNew = (createdAt: string) => Date.now() - new Date(createdAt).getTime() < NEW_DAYS * 24 * 60 * 60 * 1000

export function ProductCard({ product, store, eager = false }: { product: Product; store: Tenant; eager?: boolean }) {
  const image = mediaOf(product.images?.[0])
  const src = image?.sizes?.card?.url || image?.url
  const alt = mediaOf(product.images?.[1])
  const altSrc = alt?.sizes?.card?.url || alt?.url
  const onSale = isOnSale(product.price, product.compareAtPrice)
  const soldOut = product.stock === 0
  const low = typeof product.stock === 'number' && product.stock > 0 && product.stock <= LOW_STOCK
  const colors = product.colors ?? []
  const swatches = colors.filter((color) => color.hex)
  const href = `/products/${product.slug}`
  const cinema = presetOf(store) === 'cinema'

  return (
    <article className="card group relative">
      <div className="card-media">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {src ? (
            <>
              <Image
                src={src}
                alt=""
                fill
                loading={eager ? 'eager' : 'lazy'}
                sizes="(min-width: 1024px) 25vw, 50vw"
                className={`object-cover ${soldOut ? 'opacity-60' : ''}`}
              />
              {/* Second angle fades in on hover. */}
              {altSrc && <Image src={altSrc} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="card-alt object-cover" />}
            </>
          ) : (
            <span className="flex h-full items-center justify-center p-6 text-center font-heading text-lg text-muted">{product.title}</span>
          )}
        </Link>
        {/* One badge at a time, most useful first. */}
        {soldOut ? (
          <Badge>Sold out</Badge>
        ) : onSale ? (
          <span className="badge-sale num pointer-events-none absolute left-2 top-2 sm:left-3 sm:top-3">
            {Math.round((1 - product.price / product.compareAtPrice!) * 100)}% off
          </span>
        ) : low ? (
          <Badge>Only {product.stock} left</Badge>
        ) : (
          isNew(product.createdAt) && <Badge>New</Badge>
        )}
        {!soldOut && (
          <QuickAdd
            cover={src ?? null}
            product={{
              id: product.id,
              slug: product.slug ?? '',
              title: product.title,
              price: product.price,
              was: product.compareAtPrice,
              image: image?.sizes?.thumbnail?.url ?? image?.url,
              stock: product.stock,
              sizes: (product.sizes ?? []).map(({ value }) => value),
              colors: colors.map(({ name, hex, image: photo }) => {
                const media = mediaOf(photo)
                return { name, hex, image: media?.sizes?.card?.url ?? media?.url }
              }),
            }}
          />
        )}
      </div>
      <div className="card-body mt-3.5 space-y-1">
        <h3 className={cinema ? 'cinema-caption' : '!font-body text-[0.9375rem] !font-medium leading-snug !tracking-normal'}>
          <Link href={href} className="line-clamp-2 transition group-hover:text-accent-ink">
            {product.title}
          </Link>
        </h3>
        <div className="flex min-h-6 items-center justify-between gap-2">
          <Price price={product.price} was={product.compareAtPrice} currency={store.currency} locale={store.locale} className="text-sm" />
          {swatches.length > 1 && (
            <span className="hidden shrink-0 items-center gap-1 sm:flex">
              <span className="sr-only">{colors.length} colors</span>
              {swatches.slice(0, MAX_SWATCHES).map((color) => (
                <span key={color.name} aria-hidden title={color.name} className="size-3 rounded-full border border-fg/20" style={{ background: color.hex! }} />
              ))}
              {swatches.length > MAX_SWATCHES && (
                <span aria-hidden className="num text-xs text-muted">
                  +{swatches.length - MAX_SWATCHES}
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="badge pointer-events-none absolute left-2 top-2 rounded-full bg-bg px-2.5 py-1 text-[11px] font-semibold text-fg shadow-sm sm:left-3 sm:top-3">
      {children}
    </span>
  )
}

const COLUMNS: Record<string, string> = { '2': 'lg:grid-cols-2', '3': 'lg:grid-cols-3', '4': 'lg:grid-cols-4' }

type GridProps = {
  products: Product[]
  store: Tenant
  columns?: string | null
  // How many cards are on screen at once when the page opens; their photos load first.
  eager?: number
  // Landscape photos, for looks that show a few pieces large.
  wide?: boolean
}

export function ProductGrid({ products, store, columns = '4', eager = 0, wide = false }: GridProps) {
  if (!products.length) return <p className="py-12 text-center text-muted">No products yet.</p>
  return (
    <div className={`product-grid grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-6 sm:gap-y-12 ${COLUMNS[columns ?? '4'] ?? COLUMNS['4']} ${wide ? 'product-grid-wide' : ''}`}>
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} store={store} eager={index < eager} />
      ))}
    </div>
  )
}

export function ProductGridSkeleton({ count = 8, columns = '4' }: { count?: number; columns?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-6 sm:gap-y-12 ${COLUMNS[columns]}`} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <div className="skeleton aspect-[4/5]" />
          <div className="skeleton mt-3.5 h-5 w-3/4" />
          <div className="skeleton mt-1.5 h-5 w-1/3" />
        </div>
      ))}
    </div>
  )
}
