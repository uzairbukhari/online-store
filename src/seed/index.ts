import type { Payload } from 'payload'

import { PRESETS } from '@/lib/theme'
import { seedStores } from './data'

// Creates the demo stores. Safe to re-run: stores that already exist are skipped.
export const seed = async (payload: Payload) => {
  for (const store of seedStores) {
    const existing = await payload.find({ collection: 'tenants', where: { slug: { equals: store.slug } }, limit: 1 })
    if (existing.docs.length) {
      payload.logger.info(`Store "${store.slug}" exists, skipping`)
      continue
    }

    const tenant = await payload.create({
      collection: 'tenants',
      data: {
        name: store.name,
        slug: store.slug,
        tagline: store.tagline,
        ...(store.preset ? { preset: store.preset, ...PRESETS[store.preset].values } : store.theme),
        currency: 'PKR',
        locale: 'en-PK',
        codEnabled: true,
        codFee: 0,
        shippingFee: 250,
        freeShippingThreshold: 10000,
      },
    })

    const categoryIds = new Map<string, number>()
    for (const title of store.categories) {
      const category = await payload.create({ collection: 'categories', data: { title, tenant: tenant.id } })
      categoryIds.set(title, category.id)
    }

    for (const product of store.products) {
      await payload.create({
        collection: 'products',
        data: {
          tenant: tenant.id,
          title: product.title,
          status: 'published',
          featured: product.featured ?? false,
          category: categoryIds.get(product.category),
          description: product.description,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          stock: product.stock,
          sizes: product.sizes?.map((value) => ({ value })),
          colors: product.colors,
          attributes: product.attributes,
        },
      })
    }

    await payload.create({
      collection: 'pages',
      data: {
        tenant: tenant.id,
        title: 'Home',
        slug: 'home',
        layout: [
          { blockType: 'banner', text: 'Cash on delivery · Free shipping over PKR 10,000', style: 'primary' },
          { blockType: 'hero', heading: store.tagline, subheading: `Discover the ${store.name} collection.`, ctaLabel: 'Shop now', ctaHref: '/products', align: 'left' },
          { blockType: 'categoryList', heading: 'Shop by category' },
          { blockType: 'productGrid', heading: 'Featured', featuredOnly: true, limit: 8, columns: '4' },
        ],
      },
    })

    payload.logger.info(`Seeded store "${store.slug}"`)
  }
}
