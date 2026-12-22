import Image from 'next/image'
import Link from 'next/link'

import { mediaOf } from '@/lib/media'
import type { Review } from '@/payload-types'
import { Stars } from './Stars'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export function ReviewCard({ review, showProduct = true }: { review: Review; showProduct?: boolean }) {
  const photo = mediaOf(review.photos?.[0])
  const product = typeof review.product === 'object' ? review.product : null
  return (
    <figure className="reveal surface flex h-full flex-col gap-4 rounded-store p-6">
      <Stars rating={review.rating} />
      <span className="sr-only">{review.rating} out of 5 stars</span>
      <blockquote className="flex-1 text-lg leading-relaxed text-fg/85">&ldquo;{review.body}&rdquo;</blockquote>
      {showProduct && product?.slug && (
        <Link href={`/products/${product.slug}`} className="text-sm text-accent-ink underline underline-offset-4">
          {product.title}
        </Link>
      )}
      <figcaption className="flex items-center gap-3 text-sm">
        {photo?.url ? (
          <Image src={photo.url} alt="" width={40} height={40} className="size-10 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-primary text-xs font-semibold text-on-primary">
            {initials(review.customerName)}
          </span>
        )}
        <span className="flex flex-col">
          <span className="font-semibold">{review.customerName}</span>
          {(review.location || review.verifiedBuyer) && (
            <span className="text-muted">
              {[review.location, review.verifiedBuyer ? 'Verified buyer' : null].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  )
}
