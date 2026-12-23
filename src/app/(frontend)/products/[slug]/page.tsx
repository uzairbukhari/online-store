import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { FeatureIcon } from '@/components/FeatureIcon'
import { AddToCart } from '@/components/product/AddToCart'
import { ProductColorProvider } from '@/components/product/ProductColor'
import { ProductGallery } from '@/components/product/ProductGallery'
import { RecentlyViewed } from '@/components/product/RecentlyViewed'
import { ShareButton } from '@/components/product/ShareButton'
import { ReviewCard } from '@/components/ReviewCard'
import { ProductGrid, ProductGridSkeleton } from '@/components/shop/ProductCard'
import { SocialIcon } from '@/components/SocialIcons'
import { Stars } from '@/components/Stars'
import { Price } from '@/components/ui/Price'
import { formatMoney } from '@/lib/money'
import { mediaOf } from '@/lib/media'
import { ziinaReady } from '@/lib/payments'
import { getProductReviews, summarize } from '@/lib/reviews'
import { whatsappLink } from '@/lib/social'
import { getProductBySlug, getRelatedProducts, requireStore } from '@/lib/store'
import type { Product, Tenant } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const store = await requireStore()
  const product = await getProductBySlug(store.id, (await params).slug)
  if (!product) return {}
  const image = mediaOf(product.images?.[0])
  return {
    title: product.title,
    description: product.description?.slice(0, 160),
    openGraph: image?.url ? { images: [image.url] } : undefined,
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const store = await requireStore()
  const product = await getProductBySlug(store.id, slug)
  if (!product) notFound()

  const showReviews = store.reviewsOnProductPages !== false
  const reviews = showReviews ? await getProductReviews(store.id, product.id) : []
  const rating = summarize(reviews)

  const images = (product.images ?? []).map(mediaOf).filter((image) => image?.url)
  const category = typeof product.category === 'object' ? product.category : null
  const colors = product.colors ?? []
  const galleryImage = (image: NonNullable<ReturnType<typeof mediaOf>>) => ({
    id: image.id,
    url: image.url!,
    alt: image.alt,
    thumb: image.sizes?.thumbnail?.url ?? image.url!,
  })
  const colorImages = Object.fromEntries(
    colors.flatMap(({ name, image }) => {
      const media = mediaOf(image)
      return media?.url ? [[name, galleryImage(media)]] : []
    }),
  )
  const thumb = images[0]?.sizes?.thumbnail?.url ?? images[0]?.url ?? null
  const low = typeof product.stock === 'number' && product.stock > 0 && product.stock <= 5
  const ask = whatsappLink(store.whatsappNumber, `Hi! I have a question about ${product.title}.`)
  const details = product.attributes ?? []

  return (
    <div className="container-store pb-10 sm:pt-6">
      <nav className="hidden pb-6 text-sm text-muted sm:block" aria-label="Breadcrumb">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/products" className="transition hover:text-fg">
              Shop
            </Link>
          </li>
          {category && (
            <li className="before:mr-2 before:content-['/']">
              <Link href={`/products?category=${category.slug}`} className="transition hover:text-fg">
                {category.title}
              </Link>
            </li>
          )}
          <li className="text-fg before:mr-2 before:text-muted before:content-['/']" aria-current="page">
            {product.title}
          </li>
        </ol>
      </nav>

      <ProductColorProvider initial={colors.length === 1 ? colors[0].name : null}>
        <div className="grid gap-6 sm:gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <ProductGallery title={product.title} images={images.map((image) => galleryImage(image!))} colorImages={colorImages} />

          <div className="lg:sticky lg:top-28 lg:self-start">
            <h1 className="text-[clamp(1.875rem,1.4rem+1.8vw,3rem)] leading-[1.08]">{product.title}</h1>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <Price price={product.price} was={product.compareAtPrice} currency={store.currency} locale={store.locale} className="text-2xl" />
              {rating.count > 0 && (
                <a href="#reviews" className="flex min-h-11 items-center gap-2 text-sm">
                  <Stars rating={rating.average} />
                  <span className="num">
                    <strong className="font-semibold">{rating.average.toFixed(1)}</strong>{' '}
                    <span className="text-muted">
                      ({rating.count} review{rating.count === 1 ? '' : 's'})
                    </span>
                  </span>
                </a>
              )}
            </div>
            {low && (
              <p className="num mt-2 flex items-center gap-2 text-sm font-medium text-accent-ink">
                <span aria-hidden className="size-1.5 rounded-full bg-current" />
                Only {product.stock} left
              </p>
            )}

            <div className="mt-7">
              <AddToCart
                full
                product={{
                  id: product.id,
                  slug: product.slug ?? slug,
                  title: product.title,
                  price: product.price,
                  was: product.compareAtPrice,
                  image: thumb,
                  stock: product.stock,
                  sizes: (product.sizes ?? []).map((size) => size.value),
                  colors: colors.map(({ name, hex }) => ({ name, hex, image: colorImages[name]?.thumb })),
                }}
              />
            </div>

            <ul className="mt-7 space-y-3 text-sm">
              {trustPoints(store).map((point) => (
                <li key={point.icon} className="flex items-center gap-3">
                  <span className="text-accent-ink">
                    <FeatureIcon name={point.icon} />
                  </span>
                  {point.label}
                </li>
              ))}
            </ul>

            <div className="mt-7 border-t border-line">
              {product.description && (
                <details className="accordion" open>
                  <summary>Description</summary>
                  <div className="space-y-4 pb-6 leading-relaxed text-fg/80">
                    {product.description.split(/\n{2,}/).map((paragraph, index) => (
                      <p key={index} className="whitespace-pre-line">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </details>
              )}
              {(details.length > 0 || product.sku) && (
                <details className="accordion" open={!product.description}>
                  <summary>Details</summary>
                  <dl className="space-y-2.5 pb-6 text-sm">
                    {details.map((attribute) => (
                      <div key={attribute.id ?? attribute.name} className="grid grid-cols-[minmax(0,9rem)_1fr] gap-4">
                        <dt className="text-muted">{attribute.name}</dt>
                        <dd>{attribute.value}</dd>
                      </div>
                    ))}
                    {product.sku && (
                      <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-4">
                        <dt className="text-muted">SKU</dt>
                        <dd className="num">{product.sku}</dd>
                      </div>
                    )}
                  </dl>
                </details>
              )}
              <details className="accordion">
                <summary>Delivery and payment</summary>
                <ul className="space-y-2 pb-6 text-sm leading-relaxed text-fg/80">
                  {deliveryFacts(store).map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </details>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-6">
              <ShareButton title={product.title} />
              {ask && (
                <a href={ask} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted transition hover:text-fg">
                  <SocialIcon platform="whatsapp" size={17} />
                  Ask about this piece
                </a>
              )}
            </div>
          </div>
        </div>
      </ProductColorProvider>

      {rating.count > 0 && (
        <section id="reviews" className="mt-20 scroll-mt-28 border-t border-line pt-12">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Product',
                name: product.title,
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: rating.average.toFixed(1),
                  reviewCount: rating.count,
                },
              }).replace(/</g, '\\u003c'),
            }}
          />
          <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
            <div className="flex flex-col gap-4">
              <h2 className="section-title">Reviews</h2>
              <p className="flex items-baseline gap-3">
                <span className="font-heading num text-5xl leading-none">{rating.average.toFixed(1)}</span>
                <span className="text-sm text-muted">out of 5 · {rating.count} review{rating.count === 1 ? '' : 's'}</span>
              </p>
              <ul className="flex flex-col gap-2 text-sm">
                {([5, 4, 3, 2, 1] as const).map((stars) => (
                  <li key={stars} className="flex items-center gap-3">
                    <span className="w-14">{stars} star{stars === 1 ? '' : 's'}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${(rating.counts[stars] / rating.count) * 100}%` }} />
                    </span>
                    <span className="num w-5 text-right">{rating.counts[stars]}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} showProduct={false} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Suspense
        fallback={
          <div className="mt-20">
            <div className="skeleton mb-8 h-10 w-64" />
            <ProductGridSkeleton count={4} />
          </div>
        }
      >
        <Related product={product} store={store} />
      </Suspense>
      <RecentlyViewed
        current={{ id: product.id, slug: product.slug ?? slug, title: product.title, price: product.price, was: product.compareAtPrice, image: thumb }}
      />
    </div>
  )
}

async function Related({ product, store }: { product: Product; store: Tenant }) {
  const products = await getRelatedProducts(store.id, product)
  if (!products.length) return null
  return (
    <section className="mt-20">
      <h2 className="section-title mb-8">You may also like</h2>
      <ProductGrid products={products} store={store} />
    </section>
  )
}

// Only promises the store actually keeps: payment options and fees follow its settings.
const trustPoints = (store: Tenant) => [
  ...(store.codEnabled ? [{ icon: 'cash', label: 'Cash on delivery' }] : []),
  ...(ziinaReady(store) ? [{ icon: 'shield', label: 'Secure card, Apple Pay and Google Pay' }] : []),
  { icon: 'truck', label: 'Nationwide delivery' },
  { icon: 'star', label: 'Checked before dispatch' },
]

const deliveryFacts = (store: Tenant) => {
  const money = (amount: number) => formatMoney(amount, store.currency, store.locale ?? undefined)
  return [
    store.shippingFee ? `Delivery costs ${money(store.shippingFee)}.` : 'Delivery is free.',
    ...(store.shippingFee && store.freeShippingThreshold ? [`Orders of ${money(store.freeShippingThreshold)} or more ship free.`] : []),
    ...(store.codEnabled ? [store.codFee ? `Pay in cash at your door for a ${money(store.codFee)} fee.` : 'Pay in cash at your door, at no extra cost.'] : []),
    ...(ziinaReady(store) ? ['Or pay online by card, Apple Pay or Google Pay.'] : []),
  ]
}
