import { headers } from 'next/headers'
import type { BeforeListTableServerProps, Where } from 'payload'

import type { Product, User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { lowOnStock, tabWhere } from '../lib/orderQueries'
import { ListTabs } from '../ui/ListTabs'
import { ProductBulkBar } from './ProductBulkBar'

const VIEWS: { key: string; label: string; where: Where | null; alert?: boolean }[] = [
  { key: 'all', label: 'All', where: null },
  { key: 'live', label: 'Live', where: tabWhere({ status: { equals: 'published' } }) },
  { key: 'draft', label: 'Drafts', where: tabWhere({ status: { equals: 'draft' } }) },
  { key: 'low', label: 'Running low', where: tabWhere(lowOnStock), alert: true },
  { key: 'out', label: 'Sold out', where: tabWhere({ stock: { equals: 0 } }) },
  { key: 'sale', label: 'On sale', where: tabWhere({ compareAtPrice: { greater_than: 0 } }) },
]

export async function ProductsToolbar({ payload, user, data }: BeforeListTableServerProps) {
  if (!user) return null
  const store = await currentStore(payload, user as User, await headers())
  const scope: Where = store ? { tenant: { equals: store.id } } : {}
  const counts = await Promise.all(
    VIEWS.map(({ where }) => payload.count({ collection: 'products', where: { and: [scope, where ?? {}] }, user, overrideAccess: false })),
  )
  const products = (data?.docs ?? []) as Product[]

  return (
    <>
      <ListTabs collection="products" tabs={VIEWS.map((view, index) => ({ ...view, count: counts[index].totalDocs }))} />
      <ProductBulkBar products={products.map(({ id, price, compareAtPrice, status }) => ({ id, price, compareAtPrice, status }))} />
    </>
  )
}
