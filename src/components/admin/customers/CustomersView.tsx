import { DefaultTemplate } from '@payloadcms/next/templates'
import { SetStepNav } from '@payloadcms/ui'
import type { AdminViewServerProps, Where } from 'payload'
import { redirect } from 'next/navigation'

import { customersFrom, searchCustomers, type CustomerOrder } from '@/lib/customers'
import type { User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { CustomerTable } from './CustomerTable'

const MAX_ORDERS = 5000
const PER_PAGE = 50

// The people behind the orders. Nothing is stored twice: the list is worked out from the orders each time.
export async function CustomersView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities } = initPageResult
  if (!req.user) redirect('/admin/login?redirect=%2Fadmin%2Fcustomers')
  const user = req.user as User
  const store = await currentStore(req.payload, user, req.headers)
  const scope: Where = store ? { tenant: { equals: store.id } } : {}
  const { docs, totalDocs } = await req.payload.find({
    collection: 'orders',
    where: scope,
    sort: '-createdAt',
    limit: MAX_ORDERS,
    depth: 0,
    user,
    overrideAccess: false,
    select: {
      orderNumber: true,
      customerName: true,
      phone: true,
      email: true,
      address: true,
      city: true,
      country: true,
      total: true,
      currency: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      createdAt: true,
      tenant: true,
    },
  })

  const everyone = customersFrom(docs as CustomerOrder[])
  const query = typeof searchParams?.q === 'string' ? searchParams.q : ''
  const sort = searchParams?.sort === 'spent' || searchParams?.sort === 'orders' ? searchParams.sort : 'recent'
  const matches = searchCustomers(everyone, query)
  // Most recent first is the order they come in.
  if (sort === 'spent') matches.sort((a, b) => b.spent - a.spent)
  if (sort === 'orders') matches.sort((a, b) => b.orders.length - a.orders.length)
  const pages = Math.max(Math.ceil(matches.length / PER_PAGE), 1)
  const page = Math.min(Math.max(Number(searchParams?.page) || 1, 1), pages)
  const returning = everyone.filter((customer) => customer.orders.length > 1).length

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user}
      viewActions={req.payload.config.admin.components.actions}
      visibleEntities={visibleEntities}
    >
      <SetStepNav nav={[{ label: 'Customers' }]} />
      <div className="counter-page">
        <header className="counter-page__head">
          <div>
            <h1>Customers</h1>
            <p>
              {everyone.length} {everyone.length === 1 ? 'person has' : 'people have'} ordered
              {returning ? `, ${returning} of them more than once` : ''}.
              {totalDocs > MAX_ORDERS ? ` Based on the latest ${MAX_ORDERS.toLocaleString('en')} orders.` : ''}
            </p>
          </div>
        </header>
        <CustomerTable
          key={`${store?.id ?? 'all'}`}
          customers={matches.slice((page - 1) * PER_PAGE, page * PER_PAGE)}
          total={matches.length}
          any={everyone.length > 0}
          query={query}
          sort={sort}
          page={page}
          pages={pages}
        />
      </div>
    </DefaultTemplate>
  )
}
