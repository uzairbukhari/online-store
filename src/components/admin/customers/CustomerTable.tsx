'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'

import type { Customer } from '@/lib/customers'
import { formatMoney } from '@/lib/money'
import { ORDER_LABEL, ORDER_TONE, type OrderStatus } from '@/lib/orderStatus'
import { whatsappDigits } from '@/lib/social'
import { zoneFor } from '@/lib/storeTime'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'

type Sort = 'recent' | 'spent' | 'orders'
type CustomerTableProps = { customers: Customer[]; total: number; any: boolean; query: string; sort: Sort; page: number; pages: number }

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: 'Most recent' },
  { value: 'spent', label: 'Highest spend' },
  { value: 'orders', label: 'Most orders' },
]

const day = (iso: string, currency: string) =>
  new Date(iso).toLocaleDateString('en-GB', { timeZone: zoneFor(currency), day: 'numeric', month: 'short', year: 'numeric' })

const orderCount = (count: number) => `${count} ${count === 1 ? 'order' : 'orders'}`

export function CustomerTable({ customers, total, any, query, sort, page, pages }: CustomerTableProps) {
  const router = useRouter()
  const [text, setText] = useState(query)
  const [open, setOpen] = useState<Customer | null>(null)
  const [loading, startTransition] = useTransition()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The palette can open this page with a new search while it is already showing.
  useEffect(() => setText(query), [query])
  useEffect(() => () => clearTimeout(timer.current), [])

  const href = (next: Partial<{ q: string; sort: Sort; page: number }>) => {
    const params = new URLSearchParams()
    const values = { q: text.trim(), sort, page: 1, ...next }
    if (values.q) params.set('q', values.q)
    if (values.sort !== 'recent') params.set('sort', values.sort)
    if (values.page > 1) params.set('page', String(values.page))
    return `/admin/customers${params.size ? `?${params}` : ''}`
  }

  const search = (value: string) => {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => startTransition(() => router.replace(href({ q: value.trim() }))), 250)
  }

  if (!any)
    return (
      <div className="counter-card counter-empty">
        <p className="counter-empty__title">No customers yet</p>
        <p>Everyone who places an order is listed here, with what they bought and how to reach them.</p>
      </div>
    )

  return (
    <>
      <div className="counter-toolbar">
        <label className="counter-toolbar__search">
          <Icon name="search" size={15} />
          <input type="search" value={text} onChange={(event) => search(event.target.value)} placeholder="Search by name, phone, email or city" aria-label="Search customers" />
          {loading ? <span className="counter-spinner" role="status" aria-label="Searching" /> : null}
        </label>
        <div className="counter-segment" role="group" aria-label="Sort customers">
          {SORTS.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={sort === value} onClick={() => startTransition(() => router.replace(href({ sort: value })))}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="counter-card counter-people" aria-busy={loading}>
        {customers.length ? (
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">City</th>
                <th scope="col">Orders</th>
                <th scope="col">Spent</th>
                <th scope="col">Last order</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.key}>
                  <td>
                    <button type="button" onClick={() => setOpen(customer)}>
                      {customer.name}
                    </button>
                    <small>{customer.phone}</small>
                  </td>
                  <td>{customer.city}</td>
                  <td className="counter-num">{customer.orders.length}</td>
                  <td className="counter-num">{formatMoney(customer.spent, customer.currency)}</td>
                  <td>{day(customer.lastOrder, customer.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="counter-empty">
            <p className="counter-empty__title">No one matches “{query}”</p>
            <button type="button" className="counter-btn counter-btn--small" onClick={() => search('')}>
              Clear search
            </button>
          </div>
        )}
      </div>

      {pages > 1 ? (
        <nav className="counter-pager" aria-label="Pages">
          <span className="counter-num">
            Page {page} of {pages} · {total} people
          </span>
          {page > 1 ? (
            <Link className="counter-btn counter-btn--small" href={href({ page: page - 1 })}>
              Previous
            </Link>
          ) : null}
          {page < pages ? (
            <Link className="counter-btn counter-btn--small" href={href({ page: page + 1 })}>
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}

      <Drawer open={open !== null} onClose={() => setOpen(null)} title={open?.name ?? 'Customer'}>
        {open ? <CustomerDetail customer={open} /> : null}
      </Drawer>
    </>
  )
}

function CustomerDetail({ customer }: { customer: Customer }) {
  const digits = whatsappDigits(customer.phone)
  return (
    <div className="counter-order">
      <div className="counter-card">
        <p className="counter-order__name">{formatMoney(customer.spent, customer.currency)} spent</p>
        <p className="counter-order__line">
          {orderCount(customer.orders.length)}, first on {day(customer.orders[customer.orders.length - 1].createdAt, customer.currency)}
        </p>
        <p className="counter-order__pay">
          {customer.address}, {customer.city}, {customer.country}
          <br />
          {customer.phone}
          {customer.email ? (
            <>
              <br />
              {customer.email}
            </>
          ) : null}
        </p>
        <div className="counter-order__contact">
          <a className="counter-btn counter-btn--small" href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`}>
            Call
          </a>
          {digits ? (
            <a className="counter-btn counter-btn--small counter-btn--wa" href={`https://wa.me/${digits}`} target="_blank" rel="noopener">
              WhatsApp
            </a>
          ) : null}
          {customer.email ? (
            <a className="counter-btn counter-btn--small" href={`mailto:${customer.email}`}>
              Email
            </a>
          ) : null}
        </div>
      </div>
      <div className="counter-card">
        <h3 className="counter-card__title">Orders</h3>
        <ul className="counter-lines">
          {customer.orders.map((order) => (
            <li key={order.id} className="counter-lines__row">
              <span>
                <Link className="counter-order-link" href={`/admin/collections/orders/${order.id}`}>
                  {order.orderNumber}
                </Link>
                <span className="counter-lines__opt">{day(order.createdAt, order.currency)}</span>
              </span>
              <span className="counter-people__order">
                <span className={`counter-badge counter-badge--${ORDER_TONE[order.status as OrderStatus]}`}>{ORDER_LABEL[order.status as OrderStatus]}</span>
                <span className="counter-num">{formatMoney(order.total, order.currency)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
