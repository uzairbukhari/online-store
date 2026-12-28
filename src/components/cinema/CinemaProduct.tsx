import Link from 'next/link'
import { Suspense, type ComponentProps } from 'react'

import { AddToCart, type BuyableProduct } from '@/components/product/AddToCart'
import { ProductColorProvider } from '@/components/product/ProductColor'
import type { GalleryImage } from '@/components/product/ProductGallery'
import { ProductReviews } from '@/components/product/ProductReviews'
import { RecentlyViewed } from '@/components/product/RecentlyViewed'
import { ShareButton } from '@/components/product/ShareButton'
import { ProductGrid, ProductGridSkeleton } from '@/components/shop/ProductCard'
import { SocialIcon } from '@/components/SocialIcons'
import { Price } from '@/components/ui/Price'
import { leadSentence } from '@/lib/leadSentence'
import { summarize } from '@/lib/reviews'
import { getRelatedProducts } from '@/lib/store'
import { deliveryFacts, trustPoints } from '@/lib/storePromises'
import type { Product, Review, Tenant } from '@/payload-types'
import { Appear } from './Appear'
import { CinemaHead } from './CinemaBlock'
import { LeadPhoto, PhotoWall } from './ProductPhotos'
import { RollText } from './RollText'

type Props = {
  product: Product
  store: Tenant
  buyable: BuyableProduct
  images: GalleryImage[]
  colorImages: Record<string, GalleryImage>
  reviews: Review[]
  ask: string | null
  viewed: ComponentProps<typeof RecentlyViewed>['current']
}

export function CinemaProduct({ product, store, buyable, images, colorImages, reviews, ask, viewed }: Props) {
  const category = typeof product.category === 'object' ? product.category : null
  const { lead, rest } = leadSentence(product.description)
  const rating = summarize(reviews)
  const low = typeof product.stock === 'number' && product.stock > 0 && product.stock <= 5
  const details = [
    // "Lining: None" tells a shopper nothing.
    ...(product.attributes ?? []).filter(({ value }) => !/^(none|n\/a|-)?$/i.test(value.trim())).map(({ name, value }) => ({ name, value })),
    ...(product.sku ? [{ name: 'SKU', value: product.sku }] : []),
  ]
  const photos = { title: product.title, images, colorImages }

  return (
    <ProductColorProvider initial={buyable.colors.length === 1 ? buyable.colors[0].name : null}>
      <section className="lead">
        <LeadPhoto {...photos} />
        <div className="lead-facts">
          <div>
            <span aria-hidden>Piece</span>
            <h1>{product.title}</h1>
          </div>
          {category && (
            <div>
              <span>Collection</span>
              <Link href={`/products?category=${encodeURIComponent(category.slug?.trim() ?? '')}`} className="hover:underline">
                {category.title.trim()}
              </Link>
            </div>
          )}
          <div>
            <span>Price</span>
            <Price price={product.price} was={product.compareAtPrice} currency={store.currency} locale={store.locale} className="lead-price" />
          </div>
          <a href="#buy" className="word-link">
            <RollText>{product.stock === 0 ? 'Sold out' : 'Buy this piece'}</RollText>
          </a>
        </div>
      </section>

      <div className="overview">
        <div className="overview-text">
          <h2 className="cinema-label">Overview</h2>
          {lead && <p className="cinema-lead-text overview-lead">{lead}</p>}
          <div className="mt-6 max-w-[37.5rem] space-y-4 text-[1.0625rem] leading-[1.4] tracking-[-0.03em] text-muted sm:text-lg sm:leading-[1.4]">
            {rest.map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-6">
            {rating.count > 0 && (
              <a href="#reviews" className="num inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                {rating.average.toFixed(1)} out of 5 from {rating.count} review{rating.count === 1 ? '' : 's'}
              </a>
            )}
            <ShareButton title={product.title} />
            {ask && (
              <a href={ask} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted transition hover:text-fg">
                <SocialIcon platform="whatsapp" size={17} />
                Ask about this piece
              </a>
            )}
          </div>
        </div>

        <div className="overview-side">
          <section id="buy" aria-label="Buy" className="scroll-mt-16">
            {low && <p className="num mb-5 text-sm font-medium">Only {product.stock} left</p>}
            <AddToCart full product={buyable} />
          </section>
          {details.length > 0 && (
            <section>
              <h2 className="cinema-label credits-head">Details</h2>
              <dl className="credits">
                {details.map(({ name, value }) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section>
            <h2 className="cinema-label credits-head">Delivery and payment</h2>
            <ul className="mt-3 space-y-1.5 text-muted">
              {deliveryFacts(store).map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
              <li>{trustPoints(store).at(-1)?.label}.</li>
            </ul>
          </section>
        </div>
      </div>

      <PhotoWall {...photos} />

      <div className="cinema-gutter">
        <ProductReviews title={product.title} reviews={reviews} />
      </div>
      <Suspense
        fallback={
          <div className="cinema-section">
            <ProductGridSkeleton count={4} columns="2" />
          </div>
        }
      >
        <MorePieces product={product} store={store} />
      </Suspense>
      <div className="cinema-gutter">
        <RecentlyViewed current={viewed} />
      </div>
    </ProductColorProvider>
  )
}

async function MorePieces({ product, store }: { product: Product; store: Tenant }) {
  const products = await getRelatedProducts(store.id, product)
  if (!products.length) return null
  return (
    <section className="cinema-section">
      <CinemaHead heading="More pieces" />
      <Appear>
        <ProductGrid products={products} store={store} columns="2" wide />
      </Appear>
    </section>
  )
}
