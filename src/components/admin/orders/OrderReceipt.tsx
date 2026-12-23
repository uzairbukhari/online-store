'use client'

import { toast } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { formatMoney } from '@/lib/money'
import { NEXT_STEP, ORDER_LABEL, ORDER_STEPS, paymentLabel, totalLabel, type OrderStatus } from '@/lib/orderStatus'
import { whatsappDigits } from '@/lib/social'
import type { Order } from '@/payload-types'

export type ReceiptOrder = Pick<
  Order,
  'orderNumber' | 'customerName' | 'phone' | 'address' | 'city' | 'country' | 'currency' | 'subtotal' | 'shippingFee' | 'codFee' | 'total' | 'items'
> & {
  id: number | string | undefined
  status: OrderStatus
  email?: string | null
  notes?: string | null
  paymentMethod?: string | null
  paymentStatus?: string | null
  createdAt?: string
}

export const slipsHref = (ids: (number | string)[]) => `/admin/packing-slips?ids=${ids.join(',')}`

// The browser's locale and time zone differ from the server's, so the time is written after mount.
export const useLocalTime = (iso: string | undefined) => {
  const [label, setLabel] = useState('')
  useEffect(() => {
    setLabel(iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')
  }, [iso])
  return label
}

// The one next step for an order, plus cancel or reopen and the packing slip.
export function OrderActions({ order, saving, onMove }: { order: ReceiptOrder; saving: boolean; onMove: (status: OrderStatus) => void }) {
  const next = NEXT_STEP[order.status]
  return (
    <>
      {next ? (
        <button type="button" className="counter-btn counter-btn--primary" disabled={saving} aria-busy={saving} onClick={() => onMove(next.to)}>
          {next.label}
        </button>
      ) : null}
      {order.id !== undefined ? (
        <a className="counter-btn" href={slipsHref([order.id])} target="_blank" rel="noopener">
          Print slip
        </a>
      ) : null}
      {order.status === 'cancelled' ? (
        <button type="button" className="counter-btn" disabled={saving} onClick={() => onMove('pending')}>
          Reopen order
        </button>
      ) : order.status !== 'delivered' ? (
        <button
          type="button"
          className="counter-btn counter-btn--ghost counter-btn--danger"
          disabled={saving}
          onClick={() => window.confirm('Cancel this order? Its items go back into stock.') && onMove('cancelled')}
        >
          Cancel order
        </button>
      ) : null}
    </>
  )
}

export function OrderSteps({ status }: { status: OrderStatus }) {
  const now = ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number])
  if (status === 'cancelled') return <p className="counter-order__cancelled">This order was cancelled. Its items went back into stock.</p>
  return (
    <ol className="counter-steps" aria-label="Order progress">
      {ORDER_STEPS.map((step, index) => (
        <li key={step} data-done={index <= now} aria-current={index === now ? 'step' : undefined}>
          {ORDER_LABEL[step]}
        </li>
      ))}
    </ol>
  )
}

// Who, what and how much. Used on the order page and in the slide-over on the orders list.
export function OrderReceipt({ order }: { order: ReceiptOrder }) {
  const money = (amount: number) => formatMoney(amount, order.currency)
  const digits = whatsappDigits(order.phone)
  const address = [order.address, order.city, order.country].filter(Boolean).join(', ')

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${order.customerName}\n${address}\n${order.phone}`)
      toast.success('Address copied')
    } catch {
      toast.error('Could not copy')
    }
  }

  return (
    <div className="counter-order__grid">
      <div className="counter-card">
        <h3 className="counter-card__title">Items</h3>
        <ul className="counter-lines">
          {(order.items ?? []).map((item, index) => (
            <li key={item.id ?? index} className="counter-lines__row">
              <span>
                <span className="counter-lines__qty">{item.quantity} ×</span> {item.title}
                {item.size || item.color ? <span className="counter-lines__opt">{[item.size, item.color].filter(Boolean).join(' · ')}</span> : null}
              </span>
              <span className="counter-num">{money(Number(item.lineTotal ?? 0))}</span>
            </li>
          ))}
        </ul>
        <dl className="counter-totals">
          <div>
            <dt>Subtotal</dt>
            <dd className="counter-num">{money(order.subtotal)}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd className="counter-num">{order.shippingFee ? money(order.shippingFee) : 'Free'}</dd>
          </div>
          {order.codFee ? (
            <div>
              <dt>Cash on delivery fee</dt>
              <dd className="counter-num">{money(order.codFee)}</dd>
            </div>
          ) : null}
          <div className="counter-totals__total">
            <dt>{totalLabel(order)}</dt>
            <dd className="counter-num">{money(order.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="counter-card">
        <h3 className="counter-card__title">Customer</h3>
        <p className="counter-order__name">{order.customerName}</p>
        <p className="counter-order__line">{address}</p>
        <p className="counter-order__line counter-num">{order.phone}</p>
        {order.email ? (
          <p className="counter-order__line">
            <a href={`mailto:${order.email}`}>{order.email}</a>
          </p>
        ) : null}
        <div className="counter-order__contact">
          {order.phone ? (
            <a className="counter-btn counter-btn--small" href={`tel:${order.phone.replace(/[^\d+]/g, '')}`}>
              Call
            </a>
          ) : null}
          {digits ? (
            <a
              className="counter-btn counter-btn--small counter-btn--wa"
              href={`https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${order.customerName}, about your order ${order.orderNumber}`)}`}
              target="_blank"
              rel="noopener"
            >
              WhatsApp
            </a>
          ) : null}
          <button type="button" className="counter-btn counter-btn--small" onClick={copyAddress}>
            Copy address
          </button>
        </div>
        {order.notes ? (
          <p className="counter-order__notes">
            <strong>Note:</strong> {order.notes}
          </p>
        ) : null}
        <p className="counter-order__pay">{paymentLabel(order)}</p>
      </div>
    </div>
  )
}
