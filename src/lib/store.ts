import 'server-only'

import { cookies, draftMode, headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import config from '@payload-config'
import type { Category, Product, Tenant } from '@/payload-types'
import { canEditStore, resolveTenantByHost } from './tenant'
import { presetOf, PREVIEW_PRESET_COOKIE } from './theme'

export const getPayloadClient = cache(async () => getPayload({ config }))

export const PREVIEW_STORE_COOKIE = 'preview-store'

// The store being previewed, or null. Draft mode alone is not trusted: the cookie outlives
// the admin session, so every request re-checks that a signed-in editor of that store is viewing.
const getPreviewStore = cache(async (): Promise<Tenant | null> => {
  if (!(await draftMode()).isEnabled) return null
  const slug = (await cookies()).get(PREVIEW_STORE_COOKIE)?.value
  if (!slug) return null
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return null
  const { docs } = await payload.find({ collection: 'tenants', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  if (!docs[0] || !canEditStore(user, docs[0].id)) return null
  // A preset picked in the Design tab but not saved yet.
  const picked = (await cookies()).get(PREVIEW_PRESET_COOKIE)?.value
  return picked ? { ...docs[0], preset: presetOf({ preset: picked }) } : docs[0]
})

export const isPreview = cache(async () => Boolean(await getPreviewStore()))

// The store for the current request, resolved from the Host header.
// In admin live preview, the store being edited is used instead.
export const getStore = cache(async (): Promise<Tenant | null> => {
  // Read the request first so Next.js treats store pages as dynamic before any DB access.
  const host = (await headers()).get('host')
  const preview = await getPreviewStore()
  if (preview) return preview
  return resolveTenantByHost(await getPayloadClient(), host)
})

export const requireStore = async (): Promise<Tenant> => {
  const store = await getStore()
  if (!store) notFound()
  return store
}

export const getCategories = cache(async (tenantId: number): Promise<Category[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'categories',
    where: { tenant: { equals: tenantId } },
    sort: 'title',
    limit: 100,
    depth: 1,
  })
  // Browsers drop a space at the end of a link, so an address saved with one would never match.
  return docs.map((category) => ({ ...category, slug: category.slug?.trim() }))
})

export type ProductFilters = {
  inStock?: boolean
  onSale?: boolean
  sizes?: string[]
  colors?: string[]
  minPrice?: number
  maxPrice?: number
}

const productWhere = (tenantId: number, { categoryId, featuredOnly, search, filters = {} }: ProductQuery): Where => ({
  and: [
    { tenant: { equals: tenantId } },
    { status: { equals: 'published' } },
    ...(categoryId ? [{ category: { equals: categoryId } }] : []),
    ...(featuredOnly ? [{ featured: { equals: true } }] : []),
    ...(search ? [{ or: [{ title: { like: search } }, { 'category.title': { like: search } }, { sku: { equals: search } }] }] : []),
    // An empty stock box means unlimited.
    ...(filters.inStock ? [{ or: [{ stock: { exists: false } }, { stock: { greater_than: 0 } }] }] : []),
    // A was-price is only accepted above the price, so having one means the product is on sale.
    ...(filters.onSale ? [{ compareAtPrice: { greater_than: 0 } }] : []),
    ...(filters.sizes?.length ? [{ 'sizes.value': { in: filters.sizes } }] : []),
    ...(filters.colors?.length ? [{ 'colors.name': { in: filters.colors } }] : []),
    ...(filters.minPrice !== undefined ? [{ price: { greater_than_equal: filters.minPrice } }] : []),
    ...(filters.maxPrice !== undefined ? [{ price: { less_than_equal: filters.maxPrice } }] : []),
  ],
})

type ProductQuery = { categoryId?: number; featuredOnly?: boolean; search?: string; filters?: ProductFilters }

export const getProducts = async ({
  tenantId,
  limit = 24,
  page = 1,
  sort = '-createdAt',
  ...query
}: ProductQuery & { tenantId: number; limit?: number; page?: number; sort?: string }) => {
  const payload = await getPayloadClient()
  return payload.find({ collection: 'products', where: productWhere(tenantId, query), sort, limit, page, depth: 1 })
}

// `values` holds every spelling found on products, so "Medium", "medium" and "Medium " are one choice.
export type FacetOption = { name: string; values: string[]; hex?: string | null }
export type ShopFacets = { sizes: FacetOption[]; colors: FacetOption[]; minPrice: number; maxPrice: number; hasSale: boolean }

const optionKey = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()

const addOption = (options: Map<string, FacetOption>, value: string, hex?: string | null) => {
  const key = optionKey(value)
  if (!key) return
  const option = options.get(key) ?? { name: value.trim().replace(/\s+/g, ' '), values: [] }
  if (!option.values.includes(value)) option.values.push(value)
  option.hex ??= hex
  options.set(key, option)
}

// Turns the picked names back into the exact values saved on products.
export const matchOptions = (picked: string[] | undefined, options: FacetOption[]) =>
  picked?.flatMap((name) => options.find((option) => optionKey(option.name) === optionKey(name))?.values ?? [name])

// What the filter panel can offer for a category or search, before any filter is applied.
export const getShopFacets = async (tenantId: number, query: Omit<ProductQuery, 'filters'>): Promise<ShopFacets> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: productWhere(tenantId, query),
    select: { price: true, compareAtPrice: true, sizes: true, colors: true },
    limit: 1000,
    pagination: false,
    depth: 0,
  })
  const sizes = new Map<string, FacetOption>()
  const colors = new Map<string, FacetOption>()
  for (const product of docs) {
    for (const { value } of product.sizes ?? []) addOption(sizes, value)
    for (const { name, hex } of product.colors ?? []) addOption(colors, name, hex)
  }
  const prices = docs.map((product) => product.price)
  return {
    sizes: [...sizes.values()],
    colors: [...colors.values()],
    minPrice: prices.length ? Math.floor(Math.min(...prices)) : 0,
    maxPrice: prices.length ? Math.ceil(Math.max(...prices)) : 0,
    hasSale: docs.some((product) => typeof product.compareAtPrice === 'number'),
  }
}

export type CategoryFacts = { count: number; from: number; off: number; pieces: string[] }

// What each category holds right now, so rows and counters never go stale.
export const getCatalogFacts = cache(async (tenantId: number) => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: productWhere(tenantId, {}),
    select: { title: true, price: true, compareAtPrice: true, category: true },
    sort: '-createdAt',
    limit: 1000,
    pagination: false,
    depth: 0,
  })
  const byCategory = new Map<number, CategoryFacts>()
  for (const { title, price, compareAtPrice, category } of docs) {
    const id = typeof category === 'object' ? category?.id : category
    if (!id) continue
    const facts = byCategory.get(id) ?? { count: 0, from: price, off: 0, pieces: [] }
    facts.count++
    facts.from = Math.min(facts.from, price)
    if (compareAtPrice && compareAtPrice > price) facts.off = Math.max(facts.off, Math.round((1 - price / compareAtPrice) * 100))
    if (facts.pieces.length < 3 && !facts.pieces.includes(title.trim())) facts.pieces.push(title.trim())
    byCategory.set(id, facts)
  }
  return { count: docs.length, from: docs.length ? Math.min(...docs.map(({ price }) => price)) : null, byCategory }
})

// Same category first, then the newest from the rest of the store.
export const getRelatedProducts = async (tenantId: number, product: Product, limit = 4): Promise<Product[]> => {
  const payload = await getPayloadClient()
  const categoryId = typeof product.category === 'object' ? product.category?.id : product.category
  const find = (where: Where[], count: number) =>
    payload.find({
      collection: 'products',
      where: { and: [{ tenant: { equals: tenantId } }, { status: { equals: 'published' } }, { id: { not_equals: product.id } }, ...where] },
      sort: '-createdAt',
      limit: count,
      depth: 1,
    })
  const same = categoryId ? (await find([{ category: { equals: categoryId } }], limit)).docs : []
  if (same.length >= limit) return same
  const rest = (await find(same.length ? [{ id: { not_in: same.map(({ id }) => id) } }] : [], limit - same.length)).docs
  return [...same, ...rest]
}

export const getProductBySlug = async (tenantId: number, slug: string): Promise<Product | null> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: {
      and: [
        { tenant: { equals: tenantId } },
        { slug: { equals: slug } },
        // Draft products are only visible to a verified editor previewing this store.
        ...((await getPreviewStore())?.id === tenantId ? [] : [{ status: { equals: 'published' as const } }]),
      ],
    },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
}

export const getPage = async (tenantId: number, slug: string) => {
  const payload = await getPayloadClient()
  const find = async (draft: boolean) => {
    const { docs } = await payload.find({
      collection: 'pages',
      where: {
        and: [
          { tenant: { equals: tenantId } },
          { slug: { equals: slug } },
          ...(draft ? [] : [{ _status: { equals: 'published' } }]),
        ],
      },
      draft,
      limit: 1,
      depth: 2,
    })
    return docs[0] ?? null
  }
  // In preview, show the latest draft. Pages created before drafts existed have no versions yet.
  // Drafts only for the store a verified editor is previewing.
  const draft = (await getPreviewStore())?.id === tenantId
  return (draft && (await find(true))) || find(false)
}


// Published pages other than the home page, for the footer's Help links.
export const getPageLinks = cache(async (tenantId: number): Promise<{ title: string; slug: string }[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'pages',
    where: {
      and: [{ tenant: { equals: tenantId } }, { _status: { equals: 'published' } }, { slug: { not_equals: 'home' } }],
    },
    sort: 'createdAt',
    limit: 20,
    depth: 0,
    select: { title: true, slug: true },
  })
  return docs.flatMap((page) => (page.slug ? [{ title: page.title, slug: page.slug }] : []))
})
