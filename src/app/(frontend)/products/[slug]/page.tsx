import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AddToCart } from '@/components/AddToCart'
import { ProductColorProvider } from '@/components/ProductColor'
import { ProductGallery } from '@/components/ProductGallery'
import { formatMoney } from '@/lib/money'
import { mediaOf } from '@/lib/media'
import { getProductBySlug, requireStore } from '@/lib/store'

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

          <div className="lg:sticky lg:top-24 lg:self-start">
            <h1 className="text-3xl sm:text-4xl">{product.title}</h1>
            <p className="mt-3 text-xl">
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

            <p className="mt-6 rounded-store bg-soft px-4 py-3 text-sm">
              Pay with cash when your order arrives.
            </p>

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
    </div>
  )
}
