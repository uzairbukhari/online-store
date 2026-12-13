import 'server-only'

import type { Where } from 'payload'

import type { Review } from '@/payload-types'
import { getPayloadClient } from './store'

export type RatingSummary = { average: number; count: number; counts: Record<1 | 2 | 3 | 4 | 5, number> }

const approved = (tenantId: number): Where[] => [{ tenant: { equals: tenantId } }, { status: { equals: 'approved' as const } }]

const SORT = ['sortOrder', '-reviewDate', '-createdAt']

// Reviews for the home page section.
export const getHomeReviews = async (
  tenantId: number,
  source: 'featured' | 'latest',
  limit: number,
): Promise<Review[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    where: {
      and: [
        ...approved(tenantId),
        source === 'featured' ? { featured: { equals: true } } : { rating: { greater_than_equal: 4 } },
      ],
    },
    sort: source === 'latest' ? ['-reviewDate', '-createdAt'] : SORT,
    limit,
    depth: 1,
    overrideAccess: false,
  })
  return docs
}

export const getProductReviews = async (tenantId: number, productId: number): Promise<Review[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    where: { and: [...approved(tenantId), { product: { equals: productId } }] },
    sort: SORT,
    limit: 50,
    depth: 1,
    overrideAccess: false,
  })
  return docs
}

export const summarize = (reviews: Pick<Review, 'rating'>[]): RatingSummary => {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as RatingSummary['counts']
  for (const { rating } of reviews) counts[Math.min(5, Math.max(1, Math.round(rating))) as 1 | 2 | 3 | 4 | 5]++
  const count = reviews.length
  const average = count ? reviews.reduce((sum, review) => sum + review.rating, 0) / count : 0
  return { average, count, counts }
}

// Average over every approved review of the store (home page section summary).
export const getStoreSummary = async (tenantId: number): Promise<RatingSummary> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    where: { and: approved(tenantId) },
    select: { rating: true },
    pagination: false,
    depth: 0,
    overrideAccess: false,
  })
  return summarize(docs)
}
