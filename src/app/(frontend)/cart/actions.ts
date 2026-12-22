'use server'

import { mediaOf } from '@/lib/media'
import { getPayloadClient, getStore } from '@/lib/store'

export type CartSnapshot = {
  id: number
  slug: string
  title: string
  price: number
  stock: number | null
  image: string | null
  sizes: string[]
  colors: string[]
}

// Today's price and stock for the products in a cart. Products that are gone, hidden or belong
// to another store are simply left out. Checkout still re-checks everything on its own.
export async function readCart(productIds: number[]): Promise<CartSnapshot[] | null> {
  const store = await getStore()
  if (!store || !Array.isArray(productIds)) return null
  const ids = [...new Set(productIds.map(Number).filter(Number.isInteger))].slice(0, 50)
  if (!ids.length) return []
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: { and: [{ id: { in: ids } }, { tenant: { equals: store.id } }, { status: { equals: 'published' } }] },
    limit: ids.length,
    depth: 1,
  })
  return docs.map((product) => {
    const image = mediaOf(product.images?.[0])
    return {
      id: product.id,
      slug: product.slug ?? '',
      title: product.title,
      price: product.price,
      stock: product.stock ?? null,
      image: image?.sizes?.thumbnail?.url ?? image?.url ?? null,
      sizes: (product.sizes ?? []).map(({ value }) => value),
      colors: (product.colors ?? []).map(({ name }) => name),
    }
  })
}
