import 'server-only'

import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'

import config from '@payload-config'
import type { Category, Product, Tenant } from '@/payload-types'
import { resolveTenantByHost } from './tenant'

export const getPayloadClient = cache(async () => getPayload({ config }))

// The store for the current request, resolved from the Host header.
export const getStore = cache(async (): Promise<Tenant | null> => {
  // Read the request first so Next.js treats store pages as dynamic before any DB access.
  const host = (await headers()).get('host')
  const payload = await getPayloadClient()
  return resolveTenantByHost(payload, host)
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
  return docs
})

export const getProducts = async ({
  tenantId,
  categoryId,
  featuredOnly,
  search,
  limit = 24,
  page = 1,
  sort = '-createdAt',
}: {
  tenantId: number
  categoryId?: number
  featuredOnly?: boolean
  search?: string
  limit?: number
  page?: number
  sort?: string
}) => {
  const payload = await getPayloadClient()
  return payload.find({
    collection: 'products',
    where: {
      and: [
        { tenant: { equals: tenantId } },
        { status: { equals: 'published' } },
        ...(categoryId ? [{ category: { equals: categoryId } }] : []),
        ...(featuredOnly ? [{ featured: { equals: true } }] : []),
        ...(search ? [{ title: { like: search } }] : []),
      ],
    },
    sort,
    limit,
    page,
    depth: 1,
  })
}

export const getProductBySlug = async (tenantId: number, slug: string): Promise<Product | null> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: {
      and: [{ tenant: { equals: tenantId } }, { slug: { equals: slug } }, { status: { equals: 'published' } }],
    },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
}

export const getPage = async (tenantId: number, slug: string) => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'pages',
    where: { and: [{ tenant: { equals: tenantId } }, { slug: { equals: slug } }] },
    limit: 1,
    depth: 2,
  })
  return docs[0] ?? null
}

