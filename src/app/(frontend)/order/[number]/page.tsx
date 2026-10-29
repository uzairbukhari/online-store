import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { formatMoney } from '@/lib/money'
import { getPayloadClient, requireStore } from '@/lib/store'
import type { Order } from '@/payload-types'

export const metadata: Metadata = { title: 'Order confirmed', robots: { index: false } }

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ number }, { t }] = await Promise.all([params, searchParams])
  const store = await requireStore()
  if (!t) notFound()

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [{ orderNumber: { equals: number } }, { accessToken: { equals: t } }, { tenant: { equals: store.id } }],
    },
    limit: 1,
    depth: 0,
  })
  const order = docs[0] as Order | undefined
  if (!order) notFound()

  const money = (amount: number) => formatMoney(amount, order.currency, store.locale ?? undefined)

  return (
    <div className="container-store max-w-2xl py-16">
      <p className="text-sm uppercase tracking-widest text-accent">Thank you</p>
      <h1 className="mt-2 text-4xl">Order {order.orderNumber} received</h1>
      <p className="mt-4 text-muted">
        We will call {order.phone} to confirm your order. Please keep {money(order.total)} ready in cash at
        delivery.
      </p>

      <ul className="mt-10 divide-y divide-line border-y border-line text-sm">
        {(order.items ?? []).map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-3">
            <span>
              {item.title} × {item.quantity}
              {(item.size || item.color) && (
                <span className="block text-muted">{[item.size, item.color].filter(Boolean).join(' / ')}</span>
              )}
            </span>
            <span>{money(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-6 space-y-2 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{money(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Shipping</dt>
          <dd>{order.shippingFee ? money(order.shippingFee) : 'Free'}</dd>
        </div>
        {order.codFee > 0 && (
          <div className="flex justify-between">
            <dt>Cash on delivery fee</dt>
            <dd>{money(order.codFee)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
          <dt>Pay on delivery</dt>
          <dd>{money(order.total)}</dd>
        </div>
      </dl>

      <div className="mt-8 rounded-store bg-soft p-4 text-sm">
        <p className="font-medium">Delivering to</p>
        <p className="text-muted">
          {order.customerName}, {order.address}, {order.city}, {order.country}
        </p>
      </div>

      <Link href="/products" className="btn mt-10">
        Continue shopping
      </Link>
    </div>
  )
}
