import Image from 'next/image'
import Link from 'next/link'

import { mediaOf } from '@/lib/media'
import { safeHref } from '@/lib/social'
import { getHomeReviews, getStoreSummary } from '@/lib/reviews'
import { getCategories, getProducts } from '@/lib/store'
import type { Page, Tenant } from '@/payload-types'
import { FeatureIcon } from './FeatureIcon'
import { ProductGrid } from './shop/ProductCard'
import { ReviewCard } from './ReviewCard'
import { ReviewSpotlight } from './ReviewSpotlight'
import { Stars } from './Stars'
import { fillTokens, Prose, storeTokens } from './Prose'

type Block = NonNullable<Page['layout']>[number]

async function BlockView({ block, store }: { block: Block; store: Tenant }) {
  switch (block.blockType) {
    case 'hero': {
      const image = mediaOf(block.image)
      const centered = block.align === 'center'
      const lightText = block.layout !== 'split' && Boolean(image?.url) && block.overlay !== 'fade'
      const height = { medium: 'min-h-[50vh]', tall: 'min-h-[72vh]', screen: 'min-h-[calc(100svh-7.5rem)]' }[
        block.height ?? 'tall'
      ]
      // {{tagline}}, {{store}} etc. in hero text follow the store settings.
      const tokens = storeTokens(store)
      const heading = fillTokens(block.heading, tokens)
      const subheading = block.subheading ? fillTokens(block.subheading, tokens) : block.subheading
      const text = (
        <>
          {block.eyebrow && (
            <p
              className={`rise inline-flex w-fit items-center gap-2.5 rounded-full border px-4 py-1.5 text-[13px] font-medium ${lightText ? 'border-white/30 bg-black/20 text-white backdrop-blur-sm' : 'border-fg/15 bg-bg/60'}`}
            >
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
              {block.eyebrow}
            </p>
          )}
          <h1 className="rise max-w-4xl text-[clamp(2.75rem,1.6rem+5vw,6rem)] leading-[1] [animation-delay:80ms]">
            <HeroHeading text={heading} gradient={!lightText} />
          </h1>
          {subheading && (
            <p className="rise max-w-xl text-lg opacity-90 [animation-delay:160ms]">{subheading}</p>
          )}
          {(block.ctaLabel || block.secondaryLabel) && (
            <div className={`rise flex flex-wrap gap-3 [animation-delay:240ms] ${centered ? 'justify-center' : ''}`}>
              {block.ctaLabel && (
                <Link href={block.ctaHref || '/products'} className={`btn ${lightText ? 'ring-1 ring-white/25' : ''}`}>
                  {block.ctaLabel}
                </Link>
              )}
              {block.secondaryLabel && (
                <Link href={block.secondaryHref || '/products'} className={`btn-outline ${lightText ? 'border-white/50 bg-black/15 text-white backdrop-blur-sm hover:border-white hover:bg-white hover:text-black' : ''}`}>
                  {block.secondaryLabel}
                </Link>
              )}
            </div>
          )}
        </>
      )

      if (block.layout === 'split') {
        return (
          <section className="bg-tint relative overflow-hidden">
            <div aria-hidden className="glow" />
            <div className={`container-store relative grid items-center gap-10 py-12 md:grid-cols-2 lg:gap-16 ${height}`}>
              <div className={`flex flex-col gap-6 ${centered ? 'items-center text-center' : ''}`}>{text}</div>
              <div className="rise relative aspect-[4/5] overflow-hidden rounded-store bg-soft shadow-2xl shadow-fg/20 ring-1 ring-fg/10 [animation-delay:120ms]">
                {image?.url && (
                  <Image
                    src={image.url}
                    alt={image.alt}
                    fill
                    priority
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="hero-zoom object-cover"
                  />
                )}
              </div>
            </div>
          </section>
        )
      }

      // Full-width: a gradient behind the text keeps it readable on any photo.
      const overlay = image?.url
        ? {
            none: '',
            light: 'from-black/35',
            medium: 'from-black/55',
            dark: 'from-black/75',
            fade: 'from-bg/85 via-bg/40',
          }[block.overlay ?? 'medium']
        : ''
      return (
        <section className={`grain relative overflow-hidden ${image?.url ? 'bg-fg' : 'bg-tint'}`}>
          {!image?.url && <div aria-hidden className="glow" />}
          {image?.url && (
            <Image src={image.url} alt={image.alt} fill priority sizes="100vw" className="hero-zoom object-cover" />
          )}
          {overlay && (
            <div
              aria-hidden
              className={`absolute inset-0 ${centered ? 'bg-radial' : 'bg-gradient-to-r'} ${overlay} to-transparent`}
            />
          )}
          <div
            className={`container-store relative flex flex-col justify-center gap-6 py-20 ${height} ${centered ? 'items-center text-center' : ''} ${lightText ? 'text-white' : ''}`}
          >
            {text}
          </div>
        </section>
      )
    }
    case 'banner': {
      const style = {
        accent: 'bg-accent text-on-accent',
        primary: 'bg-primary text-on-primary',
        subtle: 'bg-soft',
      }[block.style ?? 'accent']
      const content = block.marquee ? (
        <div className="overflow-hidden py-3 text-sm font-medium uppercase tracking-[0.2em]">
          <span className="sr-only">{block.text}</span>
          <div aria-hidden className="marquee-track">
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index} className="flex items-center gap-10 pr-10">
                {block.text}
                <span className="opacity-60">✦</span>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="py-3 text-center text-sm font-medium tracking-wide">{block.text}</p>
      )
      const href = safeHref(block.href)
      return <div className={style}>{href ? <Link href={href}>{content}</Link> : content}</div>
    }
    case 'categoryList': {
      const categories = await getCategories(store.id)
      if (!categories.length) return null
      return (
        <section className="container-store py-16">
          {block.heading && <h2 className="section-title reveal mb-6 sm:mb-8">{block.heading}</h2>}
          <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${categories.length > 5 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
            {categories.map((category, index) => {
              const image = mediaOf(category.image)
              const { feature, tile } = categoryTile(index, categories.length)
              return (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className={`reveal group relative flex items-end overflow-hidden rounded-store bg-soft p-3 sm:p-4 ${tile}`}
                >
                  {image?.url ? (
                    <Image
                      src={image.url}
                      alt={image.alt}
                      fill
                      sizes={feature ? '50vw' : '25vw'}
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div aria-hidden className="bg-tint absolute inset-0" />
                  )}
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                  <span className="relative flex w-full items-center justify-between gap-3 p-1 text-white sm:p-2">
                    <span className={`font-heading leading-tight ${feature ? 'text-2xl sm:text-4xl' : 'text-lg sm:text-2xl'}`}>{category.title}</span>
                    <span aria-hidden className="transition duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )
    }
    case 'productGrid': {
      const categoryId = typeof block.category === 'object' ? block.category?.id : (block.category ?? undefined)
      const category = block.category && typeof block.category === 'object' ? block.category : null
      const { docs } = await getProducts({
        tenantId: store.id,
        categoryId,
        featuredOnly: Boolean(block.featuredOnly),
        limit: block.limit ?? 8,
      })
      // A "featured only" section stays hidden until the store marks something as featured.
      if (block.featuredOnly && !docs.length) return null
      return (
        <section className="container-store py-16">
          {block.heading && (
            <div className="reveal mb-8 flex items-end justify-between gap-4">
              <h2 className="section-title">{block.heading}</h2>
              <Link href={category ? `/products?category=${category.slug}` : '/products'} className="link shrink-0 py-2 text-sm font-medium">
                View all
              </Link>
            </div>
          )}
          <ProductGrid products={docs} store={store} columns={block.columns} />
        </section>
      )
    }
    case 'promo': {
      const image = mediaOf(block.image)
      const dark = block.tone === 'dark'
      const tone = { plain: '', tint: 'bg-tint', dark: 'grain bg-fg text-bg' }[block.tone ?? 'tint']
      return (
        <section className={`relative overflow-hidden ${tone}`}>
          {dark && <div aria-hidden className="glow opacity-60" />}
          <div className="container-store relative grid items-center gap-10 py-16 md:grid-cols-2 lg:gap-20 lg:py-24">
            <div
              className={`reveal relative aspect-[4/5] overflow-hidden rounded-store bg-soft md:aspect-square ${block.imageSide === 'right' ? 'md:order-2' : ''}`}
            >
              {image?.url && (
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition duration-700 hover:scale-105"
                />
              )}
            </div>
            <div className="reveal flex flex-col items-start gap-5">
              {block.eyebrow && (
                <p className={`text-sm font-medium ${dark ? 'opacity-75' : 'text-accent-ink'}`}>
                  {block.eyebrow}
                </p>
              )}
              <h2 className="text-[clamp(2rem,1.3rem+3vw,3.75rem)] leading-[1.04]">{block.heading}</h2>
              {block.body && <p className="max-w-md leading-relaxed opacity-80">{block.body}</p>}
              {block.ctaLabel && (
                <Link href={block.ctaHref || '/products'} className={dark ? 'btn-outline border-current hover:bg-bg hover:text-fg' : 'btn'}>
                  {block.ctaLabel}
                </Link>
              )}
            </div>
          </div>
        </section>
      )
    }
    case 'features':
      if (!block.items?.length) return null
      return (
        <section>
          <div className="container-store py-12">
            {block.heading && <h2 className="reveal mb-8 text-center text-2xl sm:text-3xl">{block.heading}</h2>}
            <ul className="grid grid-cols-2 gap-x-6 gap-y-8 border-y border-line py-8 lg:grid-cols-4">
              {block.items.map((item, index) => (
                <li key={item.id ?? index} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                  <span className="shrink-0 text-accent-ink">
                    <FeatureIcon name={item.icon} />
                  </span>
                  <span className="text-sm">
                    <span className="block font-semibold">{item.title}</span>
                    {item.text && <span className="mt-0.5 block text-muted">{item.text}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )
    case 'testimonials': {
      const reviews = await getHomeReviews(store.id, block.source ?? 'featured', block.limit ?? 6)
      // Stores with no reviews yet keep showing the quotes typed into the block.
      const legacy = reviews.length === 0 ? (block.items ?? []) : []
      if (!reviews.length && !legacy.length) return null
      const summary = block.showSummary !== false && reviews.length ? await getStoreSummary(store.id) : null
      const layout = block.layout ?? 'cards'
      return (
        <section className="bg-tint">
          <div className="container-store py-16 lg:py-24">
            <div className="mb-10 flex flex-col items-center gap-3 text-center">
              {block.eyebrow && <p className="eyebrow">{block.eyebrow}</p>}
              {block.heading && <h2 className="section-title reveal">{block.heading}</h2>}
              {summary && summary.count > 0 && (
                <p className="flex items-center gap-3 text-sm">
                  <Stars rating={summary.average} />
                  <span>
                    <strong>{summary.average.toFixed(1)}</strong> average from {summary.count} review
                    {summary.count === 1 ? '' : 's'}
                  </span>
                </p>
              )}
            </div>
            {layout === 'spotlight' && reviews.length > 0 ? (
              <ReviewSpotlight
                reviews={reviews.map((review) => ({
                  id: review.id,
                  rating: review.rating,
                  body: review.body,
                  name: review.customerName,
                  meta: review.location ?? '',
                }))}
              />
            ) : (
              <div
                className={`no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0 ${
                  layout === 'row' ? '' : 'md:grid md:grid-cols-3 md:gap-6 md:overflow-visible'
                }`}
              >
                {reviews.map((review) => (
                  <div
                    key={review.id}
                    className={`shrink-0 snap-center ${layout === 'row' ? 'w-[82%] md:w-[26rem]' : 'w-[82%] md:w-auto'}`}
                  >
                    <ReviewCard review={review} />
                  </div>
                ))}
                {legacy.map((item, index) => (
                  <figure
                    key={item.id ?? index}
                    className="reveal surface flex w-[82%] shrink-0 snap-center flex-col gap-4 rounded-store p-6 md:w-auto"
                  >
                    <Stars rating={5} />
                    <blockquote className="flex-1 text-lg leading-relaxed text-fg/85">&ldquo;{item.quote}&rdquo;</blockquote>
                    <figcaption className="text-sm">
                      <span className="font-semibold">{item.name}</span>
                      {item.location && <span className="text-muted"> · {item.location}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </section>
      )
    }
    case 'text':
      return (
        <section className="container-store max-w-3xl py-16">
          {block.heading && <h2 className="mb-4 text-3xl">{block.heading}</h2>}
          <Prose body={block.body} store={store} />
        </section>
      )
    default:
      return null
  }
}

// Tile sizes that always fill the grid: up to five categories get one large lead tile, more than
// that are shown evenly.
function categoryTile(index: number, count: number): { feature: boolean; tile: string } {
  if (count > 5) return { feature: false, tile: 'aspect-square' }
  if (count <= 2) return { feature: true, tile: `${count === 1 ? 'col-span-2 lg:col-span-4' : 'lg:col-span-2'} aspect-square lg:aspect-[2/1]` }
  if (index === 0) return { feature: true, tile: 'col-span-2 row-span-2 aspect-square lg:aspect-auto' }
  const wide = 'lg:col-span-2 lg:aspect-[2/1]'
  // On phones the last tile spans both columns when it would otherwise sit alone.
  const alone = count % 2 === 0 && index === count - 1
  const phone = alone ? 'col-span-2 aspect-[2/1]' : 'aspect-square'
  if (count === 3) return { feature: false, tile: `${phone} ${wide}` }
  if (count === 4 && index === 1) return { feature: false, tile: `${phone} ${wide}` }
  return { feature: false, tile: `${phone} lg:col-span-1 lg:aspect-square` }
}

// The headline's last word gets the brand gradient, for a futuristic accent.
function HeroHeading({ text, gradient }: { text: string; gradient: boolean }) {
  const words = text.trim().split(/\s+/)
  if (!gradient || words.length < 2) return <>{text}</>
  const last = words.pop()
  return (
    <>
      {words.join(' ')} <span className="text-gradient">{last}</span>
    </>
  )
}

export function RenderBlocks({ blocks, store }: { blocks: Page['layout']; store: Tenant }) {
  return (
    <>
      {(blocks ?? []).map((block, index) => (
        <BlockView key={block.id ?? index} block={block} store={store} />
      ))}
    </>
  )
}
