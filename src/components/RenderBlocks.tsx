import Image from 'next/image'
import Link from 'next/link'

import { mediaOf } from '@/lib/media'
import { getCategories, getProducts } from '@/lib/store'
import type { Page, Tenant } from '@/payload-types'
import { FeatureIcon } from './FeatureIcon'
import { ProductGrid } from './ProductCard'

type Block = NonNullable<Page['layout']>[number]

async function BlockView({ block, store }: { block: Block; store: Tenant }) {
  switch (block.blockType) {
    case 'hero': {
      const image = mediaOf(block.image)
      const centered = block.align === 'center'
      const height = { medium: 'min-h-[50vh]', tall: 'min-h-[72vh]', screen: 'min-h-[calc(100svh-7.5rem)]' }[
        block.height ?? 'tall'
      ]
      const text = (
        <>
          {block.eyebrow && (
            <p className="rise text-xs font-semibold uppercase tracking-[0.25em] opacity-90">{block.eyebrow}</p>
          )}
          <h1 className="rise max-w-3xl text-4xl leading-[1.05] [animation-delay:80ms] sm:text-6xl lg:text-7xl">
            {block.heading}
          </h1>
          {block.subheading && (
            <p className="rise max-w-xl text-lg opacity-90 [animation-delay:160ms]">{block.subheading}</p>
          )}
          {(block.ctaLabel || block.secondaryLabel) && (
            <div className={`rise flex flex-wrap gap-3 [animation-delay:240ms] ${centered ? 'justify-center' : ''}`}>
              {block.ctaLabel && (
                <Link href={block.ctaHref || '/products'} className="btn">
                  {block.ctaLabel}
                </Link>
              )}
              {block.secondaryLabel && (
                <Link href={block.secondaryHref || '/products'} className="btn-outline border-current">
                  {block.secondaryLabel}
                </Link>
              )}
            </div>
          )}
        </>
      )

      if (block.layout === 'split') {
        return (
          <section className="bg-tint overflow-hidden">
            <div className={`container-store grid items-center gap-10 py-12 md:grid-cols-2 lg:gap-16 ${height}`}>
              <div className={`flex flex-col gap-6 ${centered ? 'items-center text-center' : ''}`}>{text}</div>
              <div className="rise relative aspect-[4/5] overflow-hidden rounded-store bg-soft shadow-2xl shadow-fg/10 [animation-delay:120ms]">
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
      const lightText = Boolean(image?.url) && block.overlay !== 'fade'
      return (
        <section className={`relative overflow-hidden ${image?.url ? 'bg-fg' : 'bg-tint'}`}>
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
            className={`container-store relative flex flex-col justify-center gap-6 py-20 ${height} ${centered ? 'items-center text-center' : ''} ${lightText ? 'text-white [&_.btn]:bg-white [&_.btn]:text-black' : ''}`}
          >
            {text}
          </div>
        </section>
      )
    }
    case 'banner': {
      const style = {
        accent: 'bg-accent text-white',
        primary: 'bg-primary text-bg',
        subtle: 'bg-soft',
      }[block.style ?? 'accent']
      const content = <p className="py-3 text-center text-sm font-medium tracking-wide">{block.text}</p>
      return <div className={style}>{block.href ? <Link href={block.href}>{content}</Link> : content}</div>
    }
    case 'categoryList': {
      const categories = await getCategories(store.id)
      if (!categories.length) return null
      return (
        <section className="container-store py-16">
          {block.heading && <h2 className="reveal mb-8 text-3xl">{block.heading}</h2>}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => {
              const image = mediaOf(category.image)
              return (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className="reveal group relative flex aspect-square items-end overflow-hidden rounded-store bg-soft p-4"
                >
                  {image?.url && (
                    <Image src={image.url} alt={image.alt} fill sizes="25vw" className="object-cover transition duration-700 group-hover:scale-105" />
                  )}
                  <span className="relative rounded-store bg-bg px-3 py-1.5 text-sm font-medium">{category.title}</span>
                </Link>
              )
            })}
          </div>
        </section>
      )
    }
    case 'productGrid': {
      const categoryId = typeof block.category === 'object' ? block.category?.id : (block.category ?? undefined)
      const { docs } = await getProducts({
        tenantId: store.id,
        categoryId,
        featuredOnly: Boolean(block.featuredOnly),
        limit: block.limit ?? 8,
      })
      return (
        <section className="container-store py-16">
          {block.heading && (
            <div className="reveal mb-8 flex items-end justify-between gap-4">
              <h2 className="text-3xl">{block.heading}</h2>
              <Link href="/products" className="text-sm underline underline-offset-4">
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
      const tone = { plain: '', tint: 'bg-tint', dark: 'bg-fg text-bg' }[block.tone ?? 'tint']
      return (
        <section className={tone}>
          <div className="container-store grid items-center gap-10 py-16 md:grid-cols-2 lg:gap-20 lg:py-24">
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
                <p className={`text-xs font-semibold uppercase tracking-[0.25em] ${dark ? 'opacity-70' : 'text-accent'}`}>
                  {block.eyebrow}
                </p>
              )}
              <h2 className="text-3xl leading-tight sm:text-5xl">{block.heading}</h2>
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
        <section className="border-y border-line">
          <div className="container-store py-10">
            {block.heading && <h2 className="reveal mb-8 text-center text-2xl">{block.heading}</h2>}
            <ul className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
              {block.items.map((item, index) => (
                <li key={item.id ?? index} className="reveal flex flex-col items-center gap-2 text-center">
                  <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <FeatureIcon name={item.icon} />
                  </span>
                  <span className="text-sm font-semibold">{item.title}</span>
                  {item.text && <span className="text-xs text-muted">{item.text}</span>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )
    case 'testimonials':
      if (!block.items?.length) return null
      return (
        <section className="bg-tint">
          <div className="container-store py-16 lg:py-24">
            {block.heading && <h2 className="reveal mb-10 text-center text-3xl sm:text-4xl">{block.heading}</h2>}
            <div className="grid gap-6 md:grid-cols-3">
              {block.items.map((item, index) => (
                <figure
                  key={item.id ?? index}
                  className="reveal flex flex-col gap-4 rounded-store bg-bg p-6 shadow-sm shadow-fg/5"
                >
                  <span aria-hidden className="font-heading text-5xl leading-none text-accent">
                    &ldquo;
                  </span>
                  <blockquote className="-mt-4 flex-1 leading-relaxed text-fg/80">{item.quote}</blockquote>
                  <figcaption className="text-sm">
                    <span className="font-semibold">{item.name}</span>
                    {item.location && <span className="text-muted"> · {item.location}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )
    case 'text':
      return (
        <section className="container-store max-w-3xl py-16">
          {block.heading && <h2 className="mb-4 text-3xl">{block.heading}</h2>}
          {block.body.split(/\n{2,}/).map((paragraph, index) => (
            <p key={index} className="mb-4 leading-relaxed text-fg/80">
              {paragraph}
            </p>
          ))}
        </section>
      )
    default:
      return null
  }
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
