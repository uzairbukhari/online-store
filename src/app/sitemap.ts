import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

import { getCategories, getPageLinks, getPayloadClient, getStore } from '@/lib/store'

export const dynamic = 'force-dynamic'

// Every published page, category and product of the store on this domain.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const store = await getStore()
  const host = (await headers()).get('host')
  if (!store || !host) return []
  const origin = `${/(^|\.)localhost(:|$)|^127\./.test(host) ? 'http' : 'https'}://${host}`

  const payload = await getPayloadClient()
  const [categories, pages, products] = await Promise.all([
    getCategories(store.id),
    getPageLinks(store.id),
    payload.find({
      collection: 'products',
      where: { and: [{ tenant: { equals: store.id } }, { status: { equals: 'published' } }] },
      limit: 1000,
      depth: 0,
      select: { slug: true, updatedAt: true },
    }),
  ])

  return [
    { url: `${origin}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${origin}/products`, changeFrequency: 'daily', priority: 0.9 },
    ...categories.flatMap((category) =>
      category.slug
        ? [{ url: `${origin}/products?category=${category.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 }]
        : [],
    ),
    ...pages.map((page) => ({ url: `${origin}/${page.slug}`, changeFrequency: 'monthly' as const, priority: 0.5 })),
    ...products.docs.flatMap((product) =>
      product.slug
        ? [{ url: `${origin}/products/${product.slug}`, lastModified: product.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 }]
        : [],
    ),
  ]
}
