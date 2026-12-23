import Image from 'next/image'
import Link from 'next/link'

import { Price, isOnSale } from '@/components/ui/Price'
import { mediaOf } from '@/lib/media'
import type { Product, Tenant } from '@/payload-types'

// A photo with the price and name written on it, for the moving gallery.
export function GalleryCard({ product, store }: { product: Product; store: Tenant }) {
  const image = mediaOf(product.images?.[0])
  const src = image?.sizes?.card?.url || image?.url
  const soldOut = product.stock === 0
  return (
    <Link href={`/products/${product.slug}`} className="gallery-card group" draggable={false}>
      {src && <Image src={src} alt="" fill sizes="(min-width: 640px) 20rem, 70vw" draggable={false} className="object-cover" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <span className="relative flex flex-col gap-1">
        <span className="text-sm font-semibold text-white/75">
          {soldOut ? (
            'Sold out'
          ) : (
            <Price
              price={product.price}
              was={isOnSale(product.price, product.compareAtPrice) ? product.compareAtPrice : null}
              currency={store.currency}
              locale={store.locale}
              className="[&_*]:!text-inherit"
            />
          )}
        </span>
        <span className="line-clamp-2 text-xl font-semibold uppercase leading-[1.1] tracking-tight">{product.title}</span>
      </span>
    </Link>
  )
}
