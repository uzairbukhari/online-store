import type { Payload, Where } from 'payload'

import { seedStores } from './data'

// Seed prices are in PKR; rough conversion so demo prices look sensible in other currencies.
const PKR_PER_UNIT: Record<string, number> = { PKR: 1, AED: 25, SAR: 25, USD: 90, GBP: 115, EUR: 100 }

const convert = (pkr: number, currency: string) => {
  const rate = PKR_PER_UNIT[currency] ?? 1
  if (rate === 1) return pkr
  return Math.max(9, Math.round(pkr / rate / 10) * 10 - 1)
}

// Adds a demo catalog (categories, published products, home page) to an existing store.
// Safe to re-run: categories and products with the same title are skipped.
export const seedProductsIntoStore = async (payload: Payload, storeSlug: string, catalog = 'dresses') => {
  const source = seedStores.find((store) => store.slug === catalog)
  if (!source) throw new Error(`Unknown catalog "${catalog}". Use one of: ${seedStores.map((s) => s.slug).join(', ')}`)

  const { docs } = await payload.find({ collection: 'tenants', where: { slug: { equals: storeSlug } }, limit: 1 })
  const tenant = docs[0]
  if (!tenant) throw new Error(`No store with short name "${storeSlug}"`)

  const scoped = (title: string): Where => ({ and: [{ tenant: { equals: tenant.id } }, { title: { equals: title } }] })

  const categoryIds = new Map<string, number>()
  for (const title of source.categories) {
    const existing = await payload.find({ collection: 'categories', where: scoped(title), limit: 1 })
    const category = existing.docs[0] ?? (await payload.create({ collection: 'categories', data: { title, tenant: tenant.id } }))
    categoryIds.set(title, category.id)
  }

  let created = 0
  for (const product of source.products) {
    const existing = await payload.find({ collection: 'products', where: scoped(product.title), limit: 1 })
    if (existing.docs.length) continue
    await payload.create({
      collection: 'products',
      data: {
        tenant: tenant.id,
        title: product.title,
        status: 'published',
        featured: product.featured ?? false,
        category: categoryIds.get(product.category),
        description: product.description,
        price: convert(product.price, tenant.currency),
        compareAtPrice: product.compareAtPrice ? convert(product.compareAtPrice, tenant.currency) : undefined,
        stock: product.stock,
        sizes: product.sizes?.map((value) => ({ value })),
        colors: product.colors,
        attributes: product.attributes,
      },
    })
    created++
  }

  const home = await payload.find({
    collection: 'pages',
    where: { and: [{ tenant: { equals: tenant.id } }, { slug: { equals: 'home' } }] },
    limit: 1,
  })
  if (!home.docs.length) {
    await payload.create({
      collection: 'pages',
      data: {
        tenant: tenant.id,
        title: 'Home',
        slug: 'home',
        layout: [
          { blockType: 'banner', text: 'Cash on delivery available', style: 'primary' },
          {
            blockType: 'hero',
            heading: tenant.tagline || `Welcome to ${tenant.name}`,
            subheading: `Discover the ${tenant.name} collection.`,
            ctaLabel: 'Shop now',
            ctaHref: '/products',
            align: 'center',
          },
          { blockType: 'categoryList', heading: 'Shop by category' },
          { blockType: 'productGrid', heading: 'Featured', featuredOnly: true, limit: 8, columns: '3' },
        ],
      },
    })
  }

  payload.logger.info(`Store "${storeSlug}": ${categoryIds.size} categories, ${created} new products, home page ${home.docs.length ? 'kept' : 'created'}`)
}
