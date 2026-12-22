'use client'

import { useDocumentInfo, useField, useForm, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import { useState } from 'react'

import { formatMoney } from '@/lib/money'
import { ORDER_LABEL, ORDER_TONE, paymentLabel, type OrderStatus } from '@/lib/orderStatus'
import { OrderActions, OrderReceipt, OrderSteps, useLocalTime, type ReceiptOrder } from './OrderReceipt'

const text = (value: unknown) => (value == null ? '' : String(value))

// The order as a receipt at the top of its page: who, what, how much, and the one next step. Raw fields stay below.
export const OrderSummary: UIFieldClientComponent = () => {
  const { id, initialData } = useDocumentInfo()
  const { submit } = useForm()
  const status = useField<OrderStatus>({ path: 'status' })
  const [saving, setSaving] = useState(false)
  const placed = useLocalTime(initialData?.createdAt ? String(initialData.createdAt) : undefined)

  const values = useFormFields(([fields]) => ({
    orderNumber: text(fields.orderNumber?.value),
    customerName: text(fields.customerName?.value),
    phone: text(fields.phone?.value),
    email: text(fields.email?.value),
    address: text(fields.address?.value),
    city: text(fields.city?.value),
    country: text(fields.country?.value),
    notes: text(fields.notes?.value),
    currency: text(fields.currency?.value) || 'USD',
    subtotal: Number(fields.subtotal?.value ?? 0),
    shippingFee: Number(fields.shippingFee?.value ?? 0),
    codFee: Number(fields.codFee?.value ?? 0),
    total: Number(fields.total?.value ?? 0),
    paymentMethod: text(fields.paymentMethod?.value),
    paymentStatus: text(fields.paymentStatus?.value),
  }))
  const order: ReceiptOrder = { ...values, id, status: status.value ?? 'pending', items: (initialData?.items ?? []) as ReceiptOrder['items'] }

  const moveTo = async (next: OrderStatus) => {
    setSaving(true)
    status.setValue(next)
    try {
      await submit({ overrides: { status: next } })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="counter-order" aria-label="Order summary">
      <header className="counter-order__head">
        <div>
          <h2 className="counter-order__title">
            {formatMoney(order.total, order.currency)}
            <span className={`counter-badge counter-badge--${ORDER_TONE[order.status]}`}>{ORDER_LABEL[order.status]}</span>
          </h2>
          <p className="counter-order__meta">
            {paymentLabel(order)}
            {placed ? ` · placed ${placed}` : ''}
          </p>
        </div>
        <div className="counter-order__actions">
          <OrderActions order={order} saving={saving} onMove={moveTo} />
        </div>
      </header>
      <OrderSteps status={order.status} />
      <OrderReceipt order={order} />
    </section>
  )
}
