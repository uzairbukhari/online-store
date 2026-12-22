import type { AdminViewServerProps } from 'payload'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { formatMoney } from '@/lib/money'
import { totalLabel } from '@/lib/orderStatus'
import { zoneFor } from '@/lib/storeTime'
import type { Media, Order, Tenant } from '@/payload-types'
import { PrintButton } from './PrintButton'

const MAX_SLIPS = 100

// One page per order, ready to print and tuck into the parcel. Opened as /admin/packing-slips?ids=1,2,3.
export async function PackingSlips({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  const ids = String(searchParams?.ids ?? '')
    .split(',')
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, MAX_SLIPS)

  // Access rules apply, so another store's order simply is not there.
  const { docs } = ids.length
    ? await req.payload.find({ collection: 'orders', where: { id: { in: ids } }, limit: MAX_SLIPS, depth: 0, user: req.user, overrideAccess: false, sort: 'createdAt' })
    : { docs: [] }
  const orders = docs as Order[]
  const tenantIds = [...new Set(orders.map((order) => order.tenant).filter((id): id is number => typeof id === 'number'))]
  const { docs: tenants } = tenantIds.length
    ? await req.payload.find({ collection: 'tenants', where: { id: { in: tenantIds } }, depth: 1, limit: MAX_SLIPS, user: req.user, overrideAccess: false })
    : { docs: [] }
  const stores = new Map((tenants as Tenant[]).map((tenant) => [tenant.id, tenant]))

  if (!orders.length) {
    return (
      <main className="counter-slips">
        <div className="counter-empty">
          <p className="counter-empty__title">No orders to print</p>
          <p>
            <Link href="/admin/collections/orders">Back to orders</Link>
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="counter-slips">
      <div className="counter-slips__bar">
        <span>
          {orders.length} {orders.length === 1 ? 'packing slip' : 'packing slips'}
        </span>
        <PrintButton />
      </div>
      {orders.map((order) => {
        const store = stores.get(order.tenant as number)
        const logo = store?.logo && typeof store.logo === 'object' ? (store.logo as Media).url : null
        const money = (amount: number) => formatMoney(amount, order.currency)
        return (
          <article key={order.id} className="counter-slip">
            <header>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {logo ? <img src={logo} alt={store?.name ?? ''} /> : <h1>{store?.name}</h1>}
              <div>
                <strong className="counter-num">{order.orderNumber}</strong>
                <span>{new Date(order.createdAt).toLocaleDateString('en-GB', { timeZone: zoneFor(order.currency), day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
            </header>
            <section className="counter-slip__to">
              <h2>Deliver to</h2>
              <p>
                <strong>{order.customerName}</strong>
                <br />
                {order.address}
                <br />
                {order.city}, {order.country}
                <br />
                {order.phone}
              </p>
              {order.notes ? <p className="counter-slip__note">Note: {order.notes}</p> : null}
            </section>
            <table>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(order.items ?? []).map((item, index) => (
                  <tr key={item.id ?? index}>
                    <td>
                      {item.title}
                      {item.size || item.color ? <small>{[item.size, item.color].filter(Boolean).join(' · ')}</small> : null}
                    </td>
                    <td>{item.quantity}</td>
                    <td>{money(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2}>Shipping</td>
                  <td>{order.shippingFee ? money(order.shippingFee) : 'Free'}</td>
                </tr>
                {order.codFee ? (
                  <tr>
                    <td colSpan={2}>Cash on delivery fee</td>
                    <td>{money(order.codFee)}</td>
                  </tr>
                ) : null}
                <tr className="counter-slip__total">
                  <td colSpan={2}>{totalLabel(order)}</td>
                  <td>{money(order.total)}</td>
                </tr>
              </tfoot>
            </table>
            <footer>Thank you for shopping with {store?.name ?? 'us'}.</footer>
          </article>
        )
      })}
    </main>
  )
}
