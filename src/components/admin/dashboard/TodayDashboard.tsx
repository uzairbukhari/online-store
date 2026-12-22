import type { AdminViewServerProps, Where } from 'payload'
import Link from 'next/link'

import { isSuperAdminUser } from '@/access/roles'
import { formatMoney } from '@/lib/money'
import { ORDER_LABEL, ORDER_STEPS } from '@/lib/orderStatus'
import { change, countsAsSale, parseRange, RANGES, reportStart, salesReport } from '@/lib/salesReport'
import { LOW_STOCK } from '@/lib/stock'
import { hourIn, zoneFor } from '@/lib/storeTime'
import type { Order, Product, Tenant, User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { lowOnStock, tabWhere, toConfirm, unpaidCard, whereQuery } from '../lib/orderQueries'
import { setupSteps } from '../lib/setupSteps'
import { Icon } from '../ui/Icon'
import { ConfirmOrderButton, StockStepper } from './DashboardActions'
import { SalesChart } from './SalesChart'

const ADMIN = '/admin'
const ORDERS = `${ADMIN}/collections/orders`
const PRODUCTS = `${ADMIN}/collections/products`

const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 60) return `${Math.max(minutes, 1)} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

const itemCount = (order: Order) => {
  const count = order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
  return `${count} ${count === 1 ? 'item' : 'items'}`
}

const idOf = (value: unknown) => (value && typeof value === 'object' ? (value as { id: number }).id : (value as number))

function Delta({ value, before, was }: { value: number; before: number; was: string }) {
  const percent = change(value, before)
  if (percent === null) return <span className="counter-kpi__hint">Nothing to compare with yet</span>
  const tone = percent > 0 ? 'up' : percent < 0 ? 'down' : 'flat'
  // From a very small start a percentage says nothing, so only the earlier figure is shown.
  const label = percent === 0 ? 'Same as' : percent > 999 ? 'Up from' : `${percent > 0 ? '↑' : '↓'} ${Math.abs(percent)}% from`
  return (
    <span className={`counter-kpi__hint counter-delta counter-delta--${tone}`}>
      <strong className="counter-num">{label}</strong> {was}
    </span>
  )
}

// Admin home: what needs doing today, then how the store is selling.
export async function TodayDashboard({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const { payload } = req
  const user = req.user as User
  if (!user) return null
  const store = await currentStore(payload, user, req.headers)
  const superAdmin = isSuperAdminUser(user)
  const range = parseRange(searchParams?.range)
  const scope: Where = store ? { tenant: { equals: store.id } } : {}
  const query = { user, overrideAccess: false, depth: 0 } as const
  const now = new Date()

  const [recent, pending, unpaid, open, lowStock, productCount, homePage, tenants, steps] = await Promise.all([
    payload.find({
      ...query,
      collection: 'orders',
      where: { and: [scope, { createdAt: { greater_than_equal: reportStart(range, now).toISOString() } }] },
      limit: 0,
      pagination: false,
      select: { total: true, currency: true, status: true, paymentMethod: true, paymentStatus: true, createdAt: true, tenant: true, items: true },
    }),
    payload.find({ ...query, collection: 'orders', where: { and: [scope, toConfirm] }, sort: 'createdAt', limit: 6 }),
    payload.count({ ...query, collection: 'orders', where: { and: [scope, unpaidCard] } }),
    Promise.all(
      ORDER_STEPS.map((status) => payload.count({ ...query, collection: 'orders', where: { and: [scope, status === 'pending' ? toConfirm : { status: { equals: status } }] } })),
    ),
    payload.find({
      ...query,
      collection: 'products',
      where: { and: [scope, lowOnStock] },
      sort: 'stock',
      limit: 6,
      select: { title: true, stock: true, tenant: true },
    }),
    payload.count({ ...query, collection: 'products', where: scope }),
    store
      ? payload.find({ ...query, collection: 'pages', where: { and: [scope, { slug: { equals: 'home' } }] }, limit: 1, select: { slug: true } })
      : null,
    superAdmin && !store
      ? payload.find({ ...query, collection: 'tenants', limit: 100, sort: 'name', select: { name: true, currency: true, locale: true } })
      : null,
    store ? setupSteps(payload, user, store) : null,
  ])

  const orders = recent.docs as Order[]
  const currencies = new Set(orders.map((order) => order.currency))
  // Several currencies cannot be added up, so the all-stores view then counts orders instead.
  const currency = store?.currency ?? (currencies.size > 1 ? null : ([...currencies][0] ?? tenants?.docs[0]?.currency ?? 'USD'))
  const locale = store?.locale ?? 'en-US'
  const zone = zoneFor(currency)
  const report = salesReport(orders, range, now, zone)
  const today = report.days[report.days.length - 1]
  const money = (amount: number, code = currency ?? 'USD') => formatMoney(amount, code, locale)
  const average = (total: { sales: number; orders: number }) => (total.orders ? total.sales / total.orders : 0)

  const hour = hourIn(now, zone)
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = user.email.split('@')[0].split(/[._-]/)[0]
  const doneSteps = steps?.filter((step) => step.done).length ?? 0

  const from = report.days[0].date
  const perStore = tenants
    ? (tenants.docs as Tenant[]).map((tenant) => {
        const own = orders.filter((order) => idOf(order.tenant) === tenant.id && order.createdAt >= from && countsAsSale(order))
        return {
          tenant,
          orders: own.length,
          pending: own.filter((order) => order.status === 'pending').length,
          revenue: own.reduce((sum, order) => sum + order.total, 0),
        }
      })
    : null

  return (
    <div className="counter-page">
      <header className="counter-page__head">
        <div>
          <p className="counter-eyebrow">
            {greeting}, {firstName} · {now.toLocaleDateString(locale, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1>{store?.name ?? 'All stores'}</h1>
        </div>
        <nav className="counter-quick" aria-label="Quick actions">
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
          {superAdmin && !store ? (
            <Link className="counter-btn" href={`${ADMIN}/new-store`}>
              New store
            </Link>
          ) : null}
          <Link className="counter-btn counter-btn--primary" href={`${PRODUCTS}/create`}>
            Add product
          </Link>
        </nav>
      </header>

      {steps && doneSteps < steps.length ? (
        <details className="counter-card counter-setup" open={doneSteps < 4}>
          <summary>
            <span className="counter-card__title">Finish setting up {store?.name}</span>
            <span className="counter-setup__bar" aria-hidden>
              <span style={{ width: `${(doneSteps / steps.length) * 100}%` }} />
            </span>
            <span className="counter-num">
              {doneSteps} of {steps.length} done
            </span>
          </summary>
          <ol>
            {steps.map((step) => (
              <li key={step.label} className={step.done ? 'is-done' : undefined}>
                <span className="counter-setup__mark">{step.done ? <Icon name="check" size={12} /> : null}</span>
                {step.done ? (
                  <span>
                    {step.label}
                    <span className="sr-only"> (done)</span>
                  </span>
                ) : (
                  <Link href={step.href}>
                    {step.label}
                    <small>{step.hint}</small>
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      <nav className="counter-pipeline" aria-label="Orders by stage">
        {ORDER_STEPS.map((status, index) => (
          <Link key={status} href={`${ORDERS}?${whereQuery(tabWhere(status === 'pending' ? toConfirm : { status: { equals: status } }))}`} data-alert={status === 'pending' && open[index].totalDocs > 0}>
            <span>{status === 'pending' ? 'To confirm' : status === 'confirmed' ? 'To ship' : ORDER_LABEL[status]}</span>
            <strong className="counter-num">{open[index].totalDocs}</strong>
          </Link>
        ))}
      </nav>
      {unpaid.totalDocs ? (
        <p className="counter-note">
          {unpaid.totalDocs} card {unpaid.totalDocs === 1 ? 'order is' : 'orders are'} still waiting for payment, so {unpaid.totalDocs === 1 ? 'it is' : 'they are'} not counted above.{' '}
          <Link href={`${ORDERS}?${whereQuery(tabWhere(unpaidCard))}`}>See {unpaid.totalDocs === 1 ? 'it' : 'them'}</Link>
        </p>
      ) : null}

      <div className="counter-dash__grid">
        <section className="counter-card" aria-labelledby="needs-action">
          <div className="counter-card__header">
            <h2 id="needs-action" className="counter-card__title">
              Waiting to be confirmed
            </h2>
            <Link href={ORDERS} className="counter-link">
              All orders
            </Link>
          </div>
          {pending.docs.length ? (
            <ul className="counter-queue">
              {(pending.docs as Order[]).map((order) => (
                <li key={order.id} className="counter-queue__row">
                  <Link href={`${ORDERS}/${order.id}`} className="counter-queue__main">
                    <span className="counter-queue__name">{order.customerName}</span>
                    <span className="counter-queue__meta">
                      {order.city} · {itemCount(order)} · {ago(order.createdAt)}
                    </span>
                  </Link>
                  <span className="counter-queue__total counter-num">{money(order.total, order.currency)}</span>
                  <span className="counter-queue__actions">
                    <a className="counter-btn counter-btn--small" href={`tel:${order.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${order.customerName}`}>
                      Call
                    </a>
                    <ConfirmOrderButton id={order.id} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="counter-empty">
              <p className="counter-empty__title">All caught up</p>
              <p>New orders show up here so you can confirm them with the customer.</p>
            </div>
          )}
        </section>

        <section className="counter-card" aria-labelledby="running-low">
          <div className="counter-card__header">
            <h2 id="running-low" className="counter-card__title">
              Running low
            </h2>
            <Link href={lowStock.totalDocs ? `${PRODUCTS}?${whereQuery(tabWhere(lowOnStock))}` : PRODUCTS} className="counter-link">
              {lowStock.totalDocs > 6 ? `See all ${lowStock.totalDocs}` : 'All products'}
            </Link>
          </div>
          {lowStock.docs.length ? (
            <ul className="counter-stock">
              {(lowStock.docs as Product[]).map((product) => (
                <li key={product.id} className="counter-stock__row">
                  <Link href={`${PRODUCTS}/${product.id}`} className="counter-stock__title">
                    {product.title}
                  </Link>
                  <StockStepper key={`${product.id}-${product.stock}`} id={product.id} stock={product.stock ?? 0} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="counter-empty">
              <p className="counter-empty__title">{productCount.totalDocs ? 'Shelves are full' : 'No products yet'}</p>
              <p>{productCount.totalDocs ? `Live products with ${LOW_STOCK} or fewer left appear here.` : 'Add your first product to start selling.'}</p>
            </div>
          )}
        </section>
      </div>

      <div className="counter-section-head">
        <h2>Sales</h2>
        <nav className="counter-segment" aria-label="Period">
          {RANGES.map((days) => (
            <Link key={days} href={`${ADMIN}?range=${days}`} scroll={false} aria-current={days === range ? 'page' : undefined}>
              {days} days
            </Link>
          ))}
        </nav>
      </div>

      <section className="counter-kpis" aria-label={`Key numbers, last ${range} days`}>
        {currency ? (
          <div className="counter-kpi">
            <p className="counter-kpi__label">Sales</p>
            <p className="counter-kpi__value">{money(report.now.sales)}</p>
            <Delta value={report.now.sales} before={report.before.sales} was={money(report.before.sales)} />
          </div>
        ) : null}
        <div className="counter-kpi">
          <p className="counter-kpi__label">Orders</p>
          <p className="counter-kpi__value">{report.now.orders}</p>
          <Delta value={report.now.orders} before={report.before.orders} was={`${report.before.orders}`} />
        </div>
        {currency ? (
          <div className="counter-kpi">
            <p className="counter-kpi__label">Average order</p>
            <p className="counter-kpi__value">{money(Math.round(average(report.now)))}</p>
            <Delta value={average(report.now)} before={average(report.before)} was={money(Math.round(average(report.before)))} />
          </div>
        ) : null}
        <div className="counter-kpi">
          <p className="counter-kpi__label">Today so far</p>
          <p className="counter-kpi__value">{currency ? money(today.sales) : today.orders}</p>
          <span className="counter-kpi__hint">
            {today.orders} {today.orders === 1 ? 'order' : 'orders'}
          </span>
        </div>
      </section>

      <div className="counter-dash__grid">
        <section className="counter-card" aria-label="Sales per day">
          <SalesChart days={report.days} currency={currency} locale={locale} />
        </section>
        <section className="counter-card" aria-labelledby="best-sellers">
          <div className="counter-card__header">
            <h2 id="best-sellers" className="counter-card__title">
              Best sellers
            </h2>
          </div>
          {report.topProducts.length ? (
            <ol className="counter-top">
              {report.topProducts.map((product) => (
                <li key={`${product.id}-${product.title}`}>
                  {product.id ? <Link href={`${PRODUCTS}/${product.id}`}>{product.title}</Link> : <span>{product.title}</span>}
                  <span className="counter-num">
                    {currency ? money(product.sales) : null} <small>{product.units} sold</small>
                  </span>
                  <span className="counter-top__bar" aria-hidden>
                    <span style={{ width: `${(product.sales / report.topProducts[0].sales) * 100 || 0}%` }} />
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="counter-empty">
              <p className="counter-empty__title">No sales in this period</p>
              <p>Best sellers are listed here once orders come in.</p>
            </div>
          )}
        </section>
      </div>

      {perStore ? (
        <section className="counter-card" aria-labelledby="stores">
          <div className="counter-card__header">
            <h2 id="stores" className="counter-card__title">
              Stores, last {range} days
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
