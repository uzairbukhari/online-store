import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { mediaOf } from '@/lib/media'
import { formatMoney } from '@/lib/money'
import { getPayloadClient, requireStore } from '@/lib/store'
import type { Order, Product } from '@/payload-types'
import { ClearCartWhenPaid, RetryPayment } from './CardPayment'
import { PrintButton } from './PrintButton'

export const metadata: Metadata = { title: 'Order confirmed', robots: { index: false } }

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; payment?: string }> }

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ number }, { t, payment }] = await Promise.all([params, searchParams])
  const store = await requireStore()
  if (!t) notFound()

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [{ orderNumber: { equals: number } }, { accessToken: { equals: t } }, { tenant: { equals: store.id } }],
    },
    limit: 1,
    // Product -> images, for item thumbnails.
    depth: 2,
  })
  const order = docs[0] as Order | undefined
  if (!order) notFound()

  const money = (amount: number) => formatMoney(amount, order.currency, store.locale ?? undefined)
  const placed = new Date(order.createdAt).toLocaleDateString(store.locale ?? 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const firstName = order.customerName.split(' ')[0]

  // Card orders: paid, still waiting for the payment, or given up on.
  const isCard = order.paymentMethod === 'ziina'
  const paid = isCard && order.paymentStatus === 'paid'
  const cancelled = order.status === 'cancelled'
  const unpaid = isCard && !paid && !cancelled

  return (
    <div className="container-store py-12 md:py-16">
      <div className="surface mx-auto max-w-2xl overflow-hidden rounded-store">
        <div className="px-6 pt-10 pb-6 md:px-10">
          {paid && <ClearCartWhenPaid />}
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {unpaid ? 'Waiting for payment' : cancelled && isCard && !paid ? 'Order cancelled' : 'Order confirmed'}
          </p>
          <h1 className="mt-2 text-3xl md:text-4xl">
            {unpaid
              ? `Almost there, ${firstName}`
              : cancelled && isCard && !paid
                ? 'This order was cancelled'
                : `Thank you for your order, ${firstName}!`}
          </h1>
          {unpaid ? (
            <>
              <p className="mt-4 text-muted">
                {payment === 'cancelled'
                  ? 'You left the payment page before paying. '
                  : payment === 'failed'
                    ? 'The payment did not go through. '
                    : 'We have not received your payment yet. '}
                Your items are held for a short while. Complete the payment to confirm your order.
              </p>
              <RetryPayment orderNumber={order.orderNumber} accessToken={t}>
                Pay {money(order.total)} by card
              </RetryPayment>
            </>
          ) : cancelled && isCard && !paid ? (
            <p className="mt-4 text-muted">We did not receive payment in time, so the items were released. You can place the order again from the store.</p>
          ) : paid ? (
            <p className="mt-4 text-muted">
              We received your card payment and are getting your order ready for dispatch.
            </p>
          ) : (
            <p className="mt-4 text-muted">
              We have received your order and are getting it ready. Our team will call you on{' '}
              <strong className="text-fg">{order.phone}</strong> to confirm the details before dispatch.
            </p>
          )}

          <div className="mt-8 flex justify-between gap-4 rounded-store bg-soft px-5 py-4 text-sm">
            <div>
              <p className="text-muted">Order number</p>
              <p className="font-semibold">{order.orderNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-muted">Order date</p>
              <p className="font-semibold">{placed}</p>
            </div>
          </div>

          <h2 className="mt-10 text-xl">Order summary</h2>
          <ul className="mt-2 divide-y divide-line border-b border-line text-sm">
            {(order.items ?? []).map((item) => {
              const product = typeof item.product === 'object' ? (item.product as Product) : null
              const photo = mediaOf(product?.images?.[0])
              const src = photo?.sizes?.thumbnail?.url || photo?.url
              return (
                <li key={item.id} className="flex gap-4 py-4">
                  <div className="relative h-[75px] w-[60px] shrink-0 overflow-hidden rounded-store bg-soft">
                    {src && <Image src={src} alt={item.title} fill sizes="60px" className="object-cover" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{item.title}</p>
                    {(item.size || item.color) && (
                      <p className="text-muted">{[item.size, item.color].filter(Boolean).join(' / ')}</p>
                    )}
                    <p className="text-muted">
                      Qty {item.quantity} × {money(item.unitPrice)}
                    </p>
                  </div>
                  <p className="whitespace-nowrap">{money(item.lineTotal)}</p>
                </li>
              )
            })}
          </ul>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <dt>Subtotal</dt>
              <dd className="text-fg">{money(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-muted">
              <dt>Shipping</dt>
              <dd className="text-fg">{order.shippingFee ? money(order.shippingFee) : 'Free'}</dd>
            </div>
            {order.codFee > 0 && (
              <div className="flex justify-between text-muted">
                <dt>Cash on delivery fee</dt>
                <dd className="text-fg">{money(order.codFee)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
              <dt>Total</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>

          {!isCard && (
            <div className="mt-6 rounded-store border border-accent px-5 py-4 text-sm">
              <p className="font-semibold">Cash on delivery</p>
              <p>
                Please keep <strong>{money(order.total)}</strong> ready in cash when your parcel arrives.
              </p>
            </div>
          )}
          {paid && (
            <div className="mt-6 rounded-store border border-accent px-5 py-4 text-sm">
              <p className="font-semibold">Paid by card</p>
              <p>Nothing more to pay when your parcel arrives.</p>
            </div>
          )}

          <h2 className="mt-10 text-xl">Delivery address</h2>
          <address className="mt-2 text-sm not-italic leading-6 text-muted">
            {order.customerName}
            <br />
            {order.address}
            <br />
            {order.city}, {order.country}
            <br />
            {order.phone}
          </address>

          <div className="mt-10 flex flex-wrap gap-3 print:hidden">
            <Link href="/products" className="btn">
              Continue shopping
            </Link>
            <PrintButton />
          </div>
        </div>

        <div className="border-t border-line bg-soft px-6 py-5 text-center text-sm text-muted md:px-10">
          {order.email && !unpaid
            ? `A copy of this receipt has been sent to ${order.email}.`
            : 'Save this page or print it to keep your receipt.'}
        </div>
      </div>
    </div>
  )
}
