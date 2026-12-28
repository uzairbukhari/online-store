import Link from 'next/link'
import type { ReactNode } from 'react'

import { fillTokens, Prose, storeTokens } from '@/components/Prose'
import { ProductGrid } from '@/components/shop/ProductCard'
import { cropPosition, mediaOf } from '@/lib/media'
import { formatMoney } from '@/lib/money'
import { getCatalogFacts, getCategories, getProducts } from '@/lib/store'
import type { Category, Media, Page, Product, Tenant } from '@/payload-types'
import { Appear } from './Appear'
import { CinemaHero } from './CinemaHero'
import { Footage, type Shot } from './Footage'
import { Reel, type ReelItem } from './Reel'
import { RollText } from './RollText'
import { Ticker } from './Ticker'

type Block = NonNullable<Page['layout']>[number]
type Picks = Extract<Block, { blockType: 'categoryList' }>['picks']

// Smaller photos turn soft when they fill the screen, so only the first one is used however small it is.
const SHARP = 900
const MAX_SHOTS = 3
// Lifts the face clear of the title in the middle of the screen, unless the store aimed the photo itself.
const ABOVE_TITLE = '50% 22%'
const shotPosition = (image: Media) => (cropPosition(image) === '50% 12%' ? ABOVE_TITLE : cropPosition(image))

export const productShots = (product: Pick<Product, 'images'>): Shot[] =>
  (product.images ?? [])
    .map(mediaOf)
    .flatMap((image, index) => (image?.url && (index === 0 || (image.width ?? 0) >= SHARP) ? [{ url: image.url, position: shotPosition(image) }] : []))
    .slice(0, MAX_SHOTS)

const reelItem = (product: Product, store: Tenant): ReelItem[] => {
  const shots = productShots(product)
  if (!shots.length) return []
  const category = typeof product.category === 'object' ? product.category?.title.trim() : undefined
  const price = product.stock === 0 ? 'Sold out' : formatMoney(product.price, store.currency, store.locale ?? undefined)
  return [{ id: product.id, href: `/products/${product.slug}`, title: product.title.trim(), meta: [price, ...(category ? [category] : [])], shots }]
}

const categoryHref = (category: Category) => `/products?category=${encodeURIComponent(category.slug ?? '')}`

export function CinemaHead({ heading, intro }: { heading?: string | null; intro?: string | null }) {
  if (!heading && !intro) return null
  return (
    <Appear rise className="cinema-head">
      {heading && <h2 className="cinema-h2">{heading}</h2>}
      {intro && <p className="mx-auto mt-3 max-w-md whitespace-pre-line text-muted">{intro}</p>}
    </Appear>
  )
}

function MoreLink({ href, children }: { href: string; children: string }) {
  return (
    <p className="mt-12 text-center">
      <Link href={href} className="word-link">
        <RollText>{children}</RollText>
      </Link>
    </p>
  )
}

// The blocks this look draws its own way. Null draws nothing; undefined leaves the block to the shared version.
export async function cinemaBlock(block: Block, store: Tenant): Promise<ReactNode | undefined> {
  switch (block.blockType) {
    case 'hero':
      return block.layout === 'split' ? undefined : <CinemaHero block={block} store={store} />
    case 'features': {
      const tokens = storeTokens(store)
      // A promise about something the store does not have (no free delivery, say) is left out.
      const fill = (text?: string | null) =>
        text && ![...text.matchAll(/\{\{(\w+)\}\}/g)].some(([, key]) => tokens[key] === '') ? fillTokens(text, tokens) : null
      const items = (block.items ?? []).flatMap((item) => {
        const title = fill(item.title)
        return title ? [{ title, text: fill(item.text) }] : []
      })
      return items.length ? <Ticker items={items} /> : null
    }
    case 'productGrid': {
      const category = block.category && typeof block.category === 'object' ? block.category : null
      const { docs } = await getProducts({
        tenantId: store.id,
        categoryId: category?.id ?? (typeof block.category === 'number' ? block.category : undefined),
        featuredOnly: Boolean(block.featuredOnly),
        limit: block.limit ?? 8,
      })
      if (!docs.length) return null
      if (block.layout === 'carousel') {
        const items = docs.flatMap((product) => reelItem(product, store))
        return items.length ? <Reel label={block.heading || 'Selected pieces'} items={items} /> : null
      }
      return (
        <section className="cinema-section">
          <CinemaHead heading={block.heading} intro={block.intro} />
          <ProductGrid products={docs} store={store} columns={block.columns} />
          <MoreLink href={category ? categoryHref(category) : '/products'}>View all</MoreLink>
        </section>
      )
    }
    case 'statement':
      return (
        <section className="cinema-statement">
          <Appear rise>
            <p className="cinema-lead-text">{fillTokens(block.text, storeTokens(store))}</p>
          </Appear>
        </section>
      )
    case 'categoryList': {
      const [categories, { byCategory }] = await Promise.all([getCategories(store.id), getCatalogFacts(store.id)])
      // Collections with nothing in them right now are left out.
      const stocked = categories.filter(({ id }) => byCategory.has(id))
      if (!stocked.length) return null
      return block.layout === 'list' ? (
        <Services heading={block.heading} categories={stocked} />
      ) : (
        <Scenes heading={block.heading} intro={block.intro} categories={stocked} picks={block.picks} />
      )
    }
    case 'promo': {
      const image = mediaOf(block.image)
      return (
        <section data-photo={image?.url ? '' : undefined} className="reel-panel reel-single">
          {image?.url && <Footage shots={[{ url: image.url, position: cropPosition(image) }]} />}
          <span aria-hidden className="reel-shade" />
          <Appear rise className="relative max-w-3xl px-6 text-center">
            {block.eyebrow && <p className="reel-meta mb-2">{block.eyebrow}</p>}
            <h2 className="cinema-h2">{block.heading}</h2>
            {block.body && <p className="mx-auto mt-4 max-w-md text-balance font-medium">{block.body}</p>}
            {block.ctaLabel && (
              <p className="mt-6">
                <Link href={block.ctaHref || '/products'} className="word-link">
                  <RollText>{block.ctaLabel}</RollText>
                </Link>
              </p>
            )}
          </Appear>
        </section>
      )
    }
    case 'faq':
      if (!block.items?.length) return null
      return (
        <section className="cinema-section cinema-split">
          <Appear rise>
            {block.heading && <h2 className="cinema-h2">{block.heading}</h2>}
            {block.intro && <p className="mt-4 max-w-md whitespace-pre-line text-lg leading-snug text-muted">{block.intro}</p>}
          </Appear>
          <div>
            {block.items.map((item, index) => (
              <details key={item.id ?? index} className="accordion">
                <summary>{item.question}</summary>
                <div className="max-w-prose pb-6 text-muted">
                  <Prose body={item.answer} store={store} />
                </div>
              </details>
            ))}
          </div>
        </section>
      )
    default:
      return undefined
  }
}

// A label on the left, the collections in two plain columns on the right.
function Services({ heading, categories }: { heading?: string | null; categories: Category[] }) {
  const half = Math.ceil(categories.length / 2)
  return (
    <section className="services">
      <h2 className="cinema-label">{heading || 'Collections'}</h2>
      {[categories.slice(0, half), categories.slice(half)].map(
        (column, index) =>
          column.length > 0 && (
            <ul key={index}>
              {column.map((category) => (
                <li key={category.id}>
                  <Link href={categoryHref(category)}>
                    <RollText>{category.title.trim()}</RollText>
                  </Link>
                </li>
              ))}
            </ul>
          ),
      )}
    </section>
  )
}

// Collections as wide photos, two to a row, with the name written underneath.
function Scenes({ heading, intro, categories, picks }: { heading?: string | null; intro?: string | null; categories: Category[]; picks?: Picks }) {
  const scenes = picks?.length
    ? picks.flatMap(({ category: picked, label }) => {
        const category = categories.find(({ id }) => id === (typeof picked === 'object' ? picked?.id : picked))
        return category ? [{ category, name: label || category.title }] : []
      })
    : categories.map((category) => ({ category, name: category.title }))
  if (!scenes.length) return null
  return (
    <section className="cinema-section">
      <CinemaHead heading={heading} intro={intro} />
      <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2">
        {scenes.map(({ category, name }) => {
          const image = mediaOf(category.image)
          return (
            <li key={category.id}>
              <Link href={categoryHref(category)} className="group block">
                <span className="scene-photo">{image?.url && <Footage shots={[{ url: image.url, position: cropPosition(image) }]} />}</span>
                <span className="cinema-caption mt-2.5 block">
                  <RollText>{name.trim()}</RollText>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
