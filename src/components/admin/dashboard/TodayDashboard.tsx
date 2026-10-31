import type { AdminViewServerProps, Where } from 'payload'
import Link from 'next/link'

import { isSuperAdminUser } from '@/access/roles'
import { formatMoney } from '@/lib/money'
import type { Order, Product, Tenant, User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { ConfirmOrderButton, StockStepper } from './DashboardActions'

const DAY = 24 * 60 * 60 * 1000
const LOW_STOCK = 3
const ADMIN = '/admin'

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 60) return `${Math.max(minutes, 1)} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

const idOf = (value: unknown) => (value && typeof value === 'object' ? (value as { id: number }).id : (value as number))

// Seven-day bar strip; heights only, the numbers sit in the KPI above it.
function Spark({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(...values, 1)
  return (
    <svg className="counter-spark" viewBox="0 0 70 24" role="img" aria-label={label} preserveAspectRatio="none">
      {values.map((value, index) => {
        const height = Math.max((value / max) * 22, value ? 3 : 1.5)
        return (
          <rect
            key={index}
            x={index * 10 + 1}
            y={24 - height}
            width="8"
            height={height}
            rx="2"
            className={index === values.length - 1 ? 'counter-spark__today' : undefined}
          />
        )
      })}
    </svg>
  )
}

// Admin home: what needs doing today, before anything else.
export async function TodayDashboard({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  const { payload } = req
  const user = req.user as User
  const store = await currentStore(payload, user, req.headers)
  const scope: Where = store ? { tenant: { equals: store.id } } : {}
  const query = { user, overrideAccess: false, depth: 0 } as const

  const now = new Date()
  const today = startOfDay(now)
  const weekStart = new Date(today.getTime() - 6 * DAY)

  const [week, pending, lowStock, productCount, homePage, tenants] = await Promise.all([
    payload.find({
      ...query,
      collection: 'orders',
      where: { and: [scope, { createdAt: { greater_than_equal: weekStart.toISOString() } }] },
      limit: 1000,
      pagination: false,
      select: { total: true, currency: true, status: true, createdAt: true, tenant: true },
    }),
    payload.find({
      ...query,
      collection: 'orders',
      where: { and: [scope, { status: { equals: 'pending' } }] },
      sort: 'createdAt',
      limit: 6,
    }),
    payload.find({
      ...query,
      collection: 'products',
      where: { and: [scope, { status: { equals: 'published' } }, { stock: { less_than_equal: LOW_STOCK } }] },
      sort: 'stock',
      limit: 6,
      select: { title: true, stock: true, tenant: true },
    }),
    payload.count({ ...query, collection: 'products', where: scope }),
    store
      ? payload.find({
          ...query,
          collection: 'pages',
          where: { and: [scope, { slug: { equals: 'home' } }] },
          limit: 1,
          select: { slug: true },
        })
      : null,
    isSuperAdminUser(user) && !store
      ? payload.find({ ...query, collection: 'tenants', limit: 100, select: { name: true, currency: true, locale: true } })
      : null,
  ])

  const orders = (week.docs as Order[]).filter((order) => order.status !== 'cancelled')
  const currency = store?.currency ?? orders[0]?.currency ?? 'USD'
  const locale = store?.locale ?? undefined
  const money = (amount: number, code = currency) => formatMoney(amount, code, locale)

  const perDay = Array.from({ length: 7 }, (_, index) => {
    const start = weekStart.getTime() + index * DAY
    const day = orders.filter((order) => {
      const time = new Date(order.createdAt).getTime()
      return time >= start && time < start + DAY
    })
    return { count: day.length, revenue: day.reduce((sum, order) => sum + order.total, 0) }
  })
  const todayStats = perDay[6]
  const weekRevenue = perDay.reduce((sum, day) => sum + day.revenue, 0)
  const mixedCurrencies = new Set(orders.map((order) => order.currency)).size > 1

  const name = store?.name ?? 'All stores'
  const firstName = user.email.split('@')[0].split(/[._-]/)[0]
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening'

  const perStore = tenants
    ? (tenants.docs as Tenant[]).map((tenant) => {
        const own = orders.filter((order) => idOf(order.tenant) === tenant.id)
        return {
          tenant,
          orders: own.length,
          pending: own.filter((order) => order.status === 'pending').length,
          revenue: own.reduce((sum, order) => sum + order.total, 0),
        }
      })
    : null

  return (
    <div className="counter-dash">
      <header className="counter-dash__head">
        <div>
          <p className="counter-eyebrow">
            {greeting}, {firstName} · {now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="counter-display counter-dash__title">{name}</h1>
        </div>
        <nav className="counter-quick" aria-label="Quick actions">
          <Link className="counter-btn counter-btn--primary" href={`${ADMIN}/collections/products/create`}>
            + Add product
          </Link>
          {homePage?.docs[0] ? (
            <Link className="counter-btn" href={`${ADMIN}/collections/pages/${homePage.docs[0].id}`}>
              Edit home page
            </Link>
          ) : null}
          {store ? (
            <Link className="counter-btn" href={`${ADMIN}/collections/tenants/${store.id}`}>
              Store design
            </Link>
          ) : null}
          {store ? (
            <a
              className="counter-btn counter-btn--ghost"
              href={`/next/preview?store=${encodeURIComponent(store.slug)}&path=/`}
              target="_blank"
              rel="noopener"
            >
              Open store ↗
            </a>
          ) : null}
        </nav>
      </header>

      <section className="counter-kpis" aria-label="Key numbers">
        <div className="counter-kpi">
          <p className="counter-kpi__label">Orders today</p>
          <p className="counter-kpi__value counter-num">{todayStats.count}</p>
          <Spark values={perDay.map((day) => day.count)} label="Orders per day, last 7 days" />
        </div>
        <div className="counter-kpi">
          <p className="counter-kpi__label">Sales, last 7 days</p>
          <p className="counter-kpi__value counter-num">{mixedCurrencies ? `${orders.length} orders` : money(weekRevenue)}</p>
          <Spark values={perDay.map((day) => day.revenue)} label="Sales per day, last 7 days" />
        </div>
        <Link
          className={`counter-kpi counter-kpi--link${pending.totalDocs ? ' counter-kpi--alert' : ''}`}
          href={`${ADMIN}/collections/orders?where[status][equals]=pending`}
        >
          <p className="counter-kpi__label">Waiting to confirm</p>
          <p className="counter-kpi__value counter-num">{pending.totalDocs}</p>
          <p className="counter-kpi__hint">{pending.totalDocs ? 'Call or message to confirm →' : 'All caught up'}</p>
        </Link>
        <Link
          className={`counter-kpi counter-kpi--link${lowStock.totalDocs ? ' counter-kpi--warn' : ''}`}
          href={`${ADMIN}/collections/products?where[stock][less_than_equal]=${LOW_STOCK}`}
        >
          <p className="counter-kpi__label">Running low</p>
          <p className="counter-kpi__value counter-num">{lowStock.totalDocs}</p>
          <p className="counter-kpi__hint">of {productCount.totalDocs} products</p>
        </Link>
      </section>

      <div className="counter-dash__grid">
        <section className="counter-card counter-dash__orders" aria-labelledby="needs-action">
          <div className="counter-card__header">
            <h2 id="needs-action" className="counter-card__title">
              Needs action
            </h2>
            <Link href={`${ADMIN}/collections/orders`} className="counter-link">
              All orders
            </Link>
          </div>
          {pending.docs.length ? (
            <ul className="counter-queue">
              {(pending.docs as Order[]).map((order) => (
                <li key={order.id} className="counter-queue__row">
                  <Link href={`${ADMIN}/collections/orders/${order.id}`} className="counter-queue__main">
                    <span className="counter-queue__name">{order.customerName}</span>
                    <span className="counter-queue__meta">
                      {order.city} · {order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0} items · {ago(order.createdAt)}
                    </span>
                  </Link>
                  <span className="counter-queue__total counter-num">{money(order.total, order.currency)}</span>
                  <span className="counter-queue__actions">
                    <a className="counter-btn counter-btn--small counter-btn--ghost" href={`tel:${order.phone.replace(/[^\d+]/g, '')}`}>
                      Call
                    </a>
                    <ConfirmOrderButton id={order.id} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="counter-empty">
              <p className="counter-empty__title">Nothing waiting</p>
              <p>New cash on delivery orders show up here so you can confirm them with the customer.</p>
            </div>
          )}
        </section>

        <section className="counter-card" aria-labelledby="running-low">
          <div className="counter-card__header">
            <h2 id="running-low" className="counter-card__title">
              Running low
            </h2>
            <Link href={`${ADMIN}/collections/products`} className="counter-link">
              All products
            </Link>
          </div>
          {lowStock.docs.length ? (
            <ul className="counter-stock">
              {(lowStock.docs as Product[]).map((product) => (
                <li key={product.id} className="counter-stock__row">
                  <Link href={`${ADMIN}/collections/products/${product.id}`} className="counter-stock__title">
                    {product.title}
                  </Link>
                  <StockStepper id={product.id} stock={product.stock ?? 0} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="counter-empty">
              <p className="counter-empty__title">Shelves are full</p>
              <p>Products with {LOW_STOCK} or fewer units left appear here.</p>
            </div>
          )}
        </section>
      </div>

      {perStore ? (
        <section className="counter-card" aria-labelledby="stores">
          <div className="counter-card__header">
            <h2 id="stores" className="counter-card__title">
              Stores, last 7 days
            </h2>
            <Link href={`${ADMIN}/collections/tenants`} className="counter-link">
              Manage stores
            </Link>
          </div>
          <table className="counter-table">
            <thead>
              <tr>
                <th scope="col">Store</th>
                <th scope="col">Orders</th>
                <th scope="col">Waiting</th>
                <th scope="col">Sales</th>
              </tr>
            </thead>
            <tbody>
              {perStore.map(({ tenant, orders: count, pending: waiting, revenue }) => (
                <tr key={tenant.id}>
                  <td>
                    <Link href={`${ADMIN}/collections/tenants/${tenant.id}`}>{tenant.name}</Link>
                  </td>
                  <td className="counter-num">{count}</td>
                  <td className="counter-num">{waiting ? <span className="counter-badge counter-badge--warn">{waiting}</span> : 0}</td>
                  <td className="counter-num">{formatMoney(revenue, tenant.currency ?? 'USD', tenant.locale ?? undefined)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  )
}
