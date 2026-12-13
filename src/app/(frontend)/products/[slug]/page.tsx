import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AddToCart } from '@/components/AddToCart'
import { FeatureIcon } from '@/components/FeatureIcon'
import { ProductColorProvider } from '@/components/ProductColor'
import { ProductGallery } from '@/components/ProductGallery'
import { formatMoney } from '@/lib/money'
import { mediaOf } from '@/lib/media'
import { getProductReviews, summarize } from '@/lib/reviews'
import { getProductBySlug, requireStore } from '@/lib/store'
import { ReviewCard } from '@/components/ReviewCard'
import { Stars } from '@/components/Stars'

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

  const money = (amount: number) => formatMoney(amount, store.currency, store.locale ?? undefined)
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
  const onSale =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price

  return (
    <div className="container-store py-10">
      <nav className="mb-6 text-sm text-muted">
        <Link href="/products">Shop</Link>
        {category && (
          <>
            {' / '}
            <Link href={`/products?category=${category.slug}`}>{category.title}</Link>
          </>
        )}
      </nav>

      <ProductColorProvider initial={colors.length === 1 ? colors[0].name : null}>
        <div className="grid gap-10 lg:grid-cols-2">
          <ProductGallery
            title={product.title}
            images={images.map((image) => galleryImage(image!))}
            colorImages={colorImages}
          />

          <div className="surface rounded-store p-5 sm:p-8 lg:sticky lg:top-28 lg:self-start">
            {category && <p className="eyebrow mb-3">{category.title}</p>}
            <h1 className="text-4xl leading-[1.05] sm:text-5xl">{product.title}</h1>
            {rating.count > 0 && (
              <a href="#reviews" className="mt-3 flex items-center gap-3 text-sm no-underline">
                <Stars rating={rating.average} />
                <span>
                  <strong>{rating.average.toFixed(1)}</strong> · {rating.count} review{rating.count === 1 ? '' : 's'}
                </span>
              </a>
            )}
            <p className="mt-4 text-2xl font-medium">
              <span className={onSale ? 'text-accent' : ''}>{money(product.price)}</span>
              {onSale && (
                <span className="ml-3 text-base text-muted line-through">
                  {money(product.compareAtPrice!)}
                </span>
              )}
            </p>
            {typeof product.stock === 'number' && product.stock > 0 && product.stock <= 5 && (
              <p className="mt-2 text-sm text-accent">Only {product.stock} left</p>
            )}

            <div className="mt-8">
              <AddToCart
                product={{
                  id: product.id,
                  slug: product.slug ?? slug,
                  title: product.title,
                  price: product.price,
                  image: images[0]?.sizes?.thumbnail?.url ?? images[0]?.url,
                  stock: product.stock,
                  sizes: (product.sizes ?? []).map((size) => size.value),
                  colors: colors.map(({ name, hex }) => ({
                    name,
                    hex,
                    image: colorImages[name]?.thumb,
                  })),
                }}
              />
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { icon: 'cash', label: 'Cash on delivery' },
                { icon: 'truck', label: 'Nationwide delivery' },
                { icon: 'shield', label: 'Checked before dispatch' },
              ].map((item) => (
                <li key={item.icon} className="flex flex-col items-center gap-1.5 rounded-store bg-fg/[0.03] px-2 py-3">
                  <span className="text-accent">
                    <FeatureIcon name={item.icon} />
                  </span>
                  {item.label}
                </li>
              ))}
            </ul>

            {product.description && (
              <div className="mt-8 space-y-4 leading-relaxed text-fg/80">
                {product.description.split(/\n{2,}/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            )}

            {product.attributes && product.attributes.length > 0 && (
              <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
                {product.attributes.map((attribute) => (
                  <div
                    key={attribute.id ?? attribute.name}
                    className="flex justify-between gap-6 py-3"
                  >
                    <dt className="shrink-0 text-muted">{attribute.name}</dt>
                    <dd className="text-right">{attribute.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </ProductColorProvider>

      {rating.count > 0 && (
        <section id="reviews" className="mt-16 scroll-mt-28 border-t border-line pt-10">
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
              <h2 className="text-3xl">Reviews</h2>
              <p className="flex items-baseline gap-3">
                <span className="font-heading text-5xl leading-none">{rating.average.toFixed(1)}</span>
                <span className="text-sm text-muted">out of 5 · {rating.count} review{rating.count === 1 ? '' : 's'}</span>
              </p>
              <ul className="flex flex-col gap-2 text-sm">
                {([5, 4, 3, 2, 1] as const).map((stars) => (
                  <li key={stars} className="flex items-center gap-3">
                    <span className="w-14">{stars} star{stars === 1 ? '' : 's'}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${(rating.counts[stars] / rating.count) * 100}%` }} />
                    </span>
                    <span className="w-5 text-right">{rating.counts[stars]}</span>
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
    </div>
  )
}
