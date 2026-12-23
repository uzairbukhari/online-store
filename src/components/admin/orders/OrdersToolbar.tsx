import { headers } from 'next/headers'
import type { BeforeListTableServerProps, Where } from 'payload'

import { ORDER_LABEL } from '@/lib/orderStatus'
import type { Order, User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { tabWhere, toConfirm, unpaidCard } from '../lib/orderQueries'
import { ListTabs } from '../ui/ListTabs'
import { OrderBulkBar } from './OrderBulkBar'
import { OrderPeek } from './OrderPeek'

const VIEWS: { key: string; label: string; where: Where | null; alert?: boolean }[] = [
  { key: 'all', label: 'All', where: null },
  { key: 'pending', label: 'To confirm', where: tabWhere(toConfirm), alert: true },
  { key: 'confirmed', label: 'To ship', where: tabWhere({ status: { equals: 'confirmed' } }) },
  { key: 'shipped', label: ORDER_LABEL.shipped, where: tabWhere({ status: { equals: 'shipped' } }) },
  { key: 'delivered', label: ORDER_LABEL.delivered, where: tabWhere({ status: { equals: 'delivered' } }) },
  { key: 'cancelled', label: ORDER_LABEL.cancelled, where: tabWhere({ status: { equals: 'cancelled' } }) },
  { key: 'unpaid', label: 'Card not paid', where: tabWhere(unpaidCard) },
]

export async function OrdersToolbar({ payload, user, data }: BeforeListTableServerProps) {
  if (!user) return null
  const store = await currentStore(payload, user as User, await headers())
  const scope: Where = store ? { tenant: { equals: store.id } } : {}
  const counts = await Promise.all(
    VIEWS.map(({ where }) => payload.count({ collection: 'orders', where: { and: [scope, where ?? {}] }, user, overrideAccess: false })),
  )
  const tabs = VIEWS.map((view, index) => ({ ...view, count: counts[index].totalDocs })).filter((tab) => tab.key !== 'unpaid' || tab.count)
  const orders = (data?.docs ?? []) as Order[]

  return (
    <>
      <ListTabs collection="orders" tabs={tabs} />
      <OrderBulkBar statuses={Object.fromEntries(orders.map((order) => [order.id, order.status]))} />
      <OrderPeek ids={orders.map((order) => order.id)} />
    </>
  )
}
