import 'server-only'

import { cookies, draftMode, headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'

import config from '@payload-config'
import type { Category, Product, Tenant } from '@/payload-types'
import { canEditStore, resolveTenantByHost } from './tenant'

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
  return docs[0] && canEditStore(user, docs[0].id) ? docs[0] : null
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
