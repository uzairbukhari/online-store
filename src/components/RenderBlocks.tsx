import Image from 'next/image'
import Link from 'next/link'

import { mediaOf } from '@/lib/media'
import { getCategories, getProducts } from '@/lib/store'
import type { Page, Tenant } from '@/payload-types'
import { ProductGrid } from './ProductCard'

type Block = NonNullable<Page['layout']>[number]

async function BlockView({ block, store }: { block: Block; store: Tenant }) {
  switch (block.blockType) {
    case 'hero': {
      const image = mediaOf(block.image)
      const centered = block.align === 'center'
      return (
        <section className="relative overflow-hidden bg-soft">
          {image?.url && (
            <Image src={image.url} alt={image.alt} fill priority sizes="100vw" className="object-cover" />
          )}
          <div
            className={`container-store relative flex min-h-[60vh] flex-col justify-center gap-6 py-20 ${centered ? 'items-center text-center' : ''} ${image?.url ? 'text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.35)]' : ''}`}
          >
            <h1 className="max-w-3xl text-4xl leading-tight sm:text-6xl">{block.heading}</h1>
            {block.subheading && <p className="max-w-xl text-lg opacity-90">{block.subheading}</p>}
            {block.ctaLabel && (
              <Link href={block.ctaHref || '/products'} className="btn w-fit">
                {block.ctaLabel}
              </Link>
            )}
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
          {block.heading && <h2 className="mb-8 text-3xl">{block.heading}</h2>}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => {
              const image = mediaOf(category.image)
              return (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className="group relative flex aspect-square items-end overflow-hidden rounded-store bg-soft p-4"
                >
                  {image?.url && (
                    <Image src={image.url} alt={image.alt} fill sizes="25vw" className="object-cover transition group-hover:scale-105" />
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
            <div className="mb-8 flex items-end justify-between gap-4">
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
