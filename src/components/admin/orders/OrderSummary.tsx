'use client'

import { toast, useDocumentInfo, useField, useForm, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import { useEffect, useState } from 'react'

import { formatMoney } from '@/lib/money'
import { whatsappDigits } from '@/lib/social'

type Item = { title?: string; size?: string; color?: string; unitPrice?: number; quantity?: number; lineTotal?: number }

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'] as const
const STEP_LABEL: Record<string, string> = {
  pending: 'New',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}
const NEXT_ACTION: Record<string, { to: string; label: string }> = {
  pending: { to: 'confirmed', label: 'Confirm order' },
  confirmed: { to: 'shipped', label: 'Mark as shipped' },
  shipped: { to: 'delivered', label: 'Mark as delivered' },
}

const text = (value: unknown) => (typeof value === 'string' ? value : value == null ? '' : String(value))

const paymentLabel = (method: string, status: string) =>
  method === 'ziina'
    ? ({
        paid: 'Paid by card',
        awaiting_payment: 'Card payment pending',
        failed: 'Card payment failed',
        refunded: 'Card payment refunded',
      } as Record<string, string>)[status] ?? 'Card payment'
    : 'Cash on delivery'

// The order as a receipt: who, what, how much, and the one next step. Raw fields stay below.
export const OrderSummary: UIFieldClientComponent = () => {
  const { initialData } = useDocumentInfo()
  const { submit } = useForm()
  const status = useField<string>({ path: 'status' })
  const [saving, setSaving] = useState(false)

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
  const items = (initialData?.items ?? []) as Item[]
  const current = status.value ?? 'pending'
  const money = (amount: number) => formatMoney(amount, values.currency)
  const digits = whatsappDigits(values.phone)
  const fullAddress = [values.address, values.city, values.country].filter(Boolean).join(', ')
  // Formatted after mount: server and browser differ in locale and time zone.
  const [placed, setPlaced] = useState('')
  useEffect(() => {
    if (!initialData?.createdAt) return
    const date = new Date(String(initialData.createdAt))
    setPlaced(date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))
  }, [initialData?.createdAt])

  const moveTo = async (next: string) => {
    if (next === 'cancelled' && !window.confirm('Cancel this order? Its items go back into stock.')) return
    setSaving(true)
    status.setValue(next)
    try {
      await submit({ overrides: { status: next } })
    } finally {
      setSaving(false)
    }
  }

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${values.customerName}\n${fullAddress}\n${values.phone}`)
      toast.success('Address copied')
    } catch {
      toast.error('Could not copy')
    }
  }

  const next = NEXT_ACTION[current]
  const stepIndex = STEPS.indexOf(current as (typeof STEPS)[number])

  return (
    <section className="counter-order" aria-label="Order summary">
      <header className="counter-order__head">
        <div>
          <p className="counter-eyebrow">Order {values.orderNumber}</p>
          <h2 className="counter-display counter-order__title">{money(values.total)}</h2>
          <p className="counter-order__meta">
            {paymentLabel(values.paymentMethod, values.paymentStatus)}
            {placed ? ` · placed ${placed}` : ''}
          </p>
        </div>
        <div className="counter-order__actions">
          {next ? (
            <button type="button" className="counter-btn counter-btn--primary" disabled={saving} onClick={() => moveTo(next.to)}>
              {saving ? 'Saving…' : next.label}
            </button>
          ) : null}
          {current === 'cancelled' ? (
            <button type="button" className="counter-btn" disabled={saving} onClick={() => moveTo('pending')}>
              Reopen order
            </button>
          ) : current !== 'delivered' ? (
            <button type="button" className="counter-btn counter-btn--ghost" disabled={saving} onClick={() => moveTo('cancelled')}>
              Cancel order
            </button>
          ) : null}
          <button type="button" className="counter-btn counter-btn--ghost" onClick={() => window.print()}>
            Print slip
          </button>
        </div>
      </header>

      <ol className="counter-steps" aria-label="Order progress">
        {STEPS.map((step, index) => {
          const state =
            current === 'cancelled' ? 'off' : index < stepIndex ? 'done' : index === stepIndex ? 'now' : 'todo'
          return (
            <li key={step} className={`counter-steps__item counter-steps__item--${state}`} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="counter-steps__dot" aria-hidden />
              {STEP_LABEL[step]}
            </li>
          )
        })}
        {current === 'cancelled' ? <li className="counter-steps__item counter-steps__item--cancelled">Cancelled</li> : null}
      </ol>

      <div className="counter-order__grid">
        <div className="counter-card">
          <h3 className="counter-card__title">Customer</h3>
          <p className="counter-order__name">{values.customerName}</p>
          <p className="counter-order__line">{fullAddress}</p>
          {values.email ? <p className="counter-order__line">{values.email}</p> : null}
          <div className="counter-order__contact">
            {values.phone ? (
              <a className="counter-btn counter-btn--small" href={`tel:${values.phone.replace(/[^\d+]/g, '')}`}>
                Call {values.phone}
              </a>
            ) : null}
            {digits ? (
              <a
                className="counter-btn counter-btn--small counter-btn--wa"
                href={`https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${values.customerName}, about your order ${values.orderNumber}`)}`}
                target="_blank"
                rel="noopener"
              >
                WhatsApp
              </a>
            ) : null}
            <button type="button" className="counter-btn counter-btn--small counter-btn--ghost" onClick={copyAddress}>
              Copy address
            </button>
          </div>
          {values.notes ? (
            <p className="counter-order__notes">
              <strong>Note:</strong> {values.notes}
            </p>
          ) : null}
        </div>

        <div className="counter-card">
          <h3 className="counter-card__title">Items</h3>
          <ul className="counter-lines">
            {items.map((item, index) => (
              <li key={index} className="counter-lines__row">
                <span>
                  <span className="counter-lines__qty">{item.quantity}×</span> {item.title}
                  {item.size || item.color ? (
                    <span className="counter-lines__opt">{[item.size, item.color].filter(Boolean).join(' · ')}</span>
                  ) : null}
                </span>
                <span className="counter-num">{money(Number(item.lineTotal ?? 0))}</span>
              </li>
            ))}
          </ul>
          <dl className="counter-totals">
            <div>
              <dt>Subtotal</dt>
              <dd className="counter-num">{money(values.subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd className="counter-num">{values.shippingFee ? money(values.shippingFee) : 'Free'}</dd>
            </div>
            {values.codFee ? (
              <div>
                <dt>Cash on delivery fee</dt>
                <dd className="counter-num">{money(values.codFee)}</dd>
              </div>
            ) : null}
            <div className="counter-totals__total">
              <dt>Collect on delivery</dt>
              <dd className="counter-num">{money(values.total)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
