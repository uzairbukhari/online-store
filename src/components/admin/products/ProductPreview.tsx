'use client'

import { useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import { useEffect, useState } from 'react'

import { formatMoney } from '@/lib/money'
import { LOW_STOCK } from '@/lib/stock'
import { useStoreCurrency } from '../hooks/useStoreCurrency'

const idOf = (value: unknown): string | null =>
  value && typeof value === 'object' && 'id' in value ? String(value.id) : value ? String(value) : null

// Sidebar card: the product as shoppers will see it, plus what is still missing.
export const ProductPreview: UIFieldClientComponent = () => {
  const values = useFormFields(([fields]) => ({
    title: String(fields.title?.value ?? ''),
    description: String(fields.description?.value ?? ''),
    price: fields.price?.value as number | null | undefined,
    was: fields.compareAtPrice?.value as number | null | undefined,
    stock: fields.stock?.value as number | null | undefined,
    status: fields.status?.value as string | undefined,
    images: (fields.images?.value as unknown[] | null | undefined) ?? [],
    category: fields.category?.value,
  }))
  const currency = useStoreCurrency()
  const firstImage = idOf(values.images[0])
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!firstImage) return setSrc(null)
    let live = true
    fetch(`/api/media/${firstImage}?depth=0`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((media) => live && setSrc(media?.sizes?.card?.url ?? media?.url ?? null))
      .catch(() => live && setSrc(null))
    return () => {
      live = false
    }
  }, [firstImage])

  const money = (amount: number) => (currency ? formatMoney(amount, currency) : amount.toLocaleString())
  const onSale = typeof values.was === 'number' && typeof values.price === 'number' && values.was > values.price
  const stock =
    typeof values.stock !== 'number'
      ? null
      : values.stock === 0
        ? { tone: 'bad', label: 'Sold out' }
        : values.stock <= LOW_STOCK
          ? { tone: 'warn', label: `Only ${values.stock} left` }
          : { tone: 'good', label: `${values.stock} in stock` }

  const checklist = [
    { done: Boolean(values.title.trim()), label: 'Name' },
    { done: typeof values.price === 'number' && values.price > 0, label: 'Price' },
    { done: values.images.length > 0, label: 'At least one photo' },
    { done: values.images.length >= 3, label: '3 or more photos' },
    { done: values.description.trim().length >= 40, label: 'A short description' },
    { done: Boolean(values.category), label: 'Category' },
  ]
  const score = checklist.filter((item) => item.done).length

  return (
    <div className="counter-preview">
      <p className="counter-eyebrow">In the store</p>
      <div className="counter-preview__card">
        <div className="counter-preview__media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt="" /> : <span>No photo yet</span>}
          {onSale ? <span className="counter-preview__sale">Sale</span> : null}
          {values.status !== 'published' ? <span className="counter-preview__draft">Hidden draft</span> : null}
        </div>
        <div className="counter-preview__body">
          <p className="counter-preview__title">{values.title || 'Untitled product'}</p>
          <p className="counter-preview__price">
            {typeof values.price === 'number' ? <span>{money(values.price)}</span> : <span className="counter-cell-muted">No price</span>}
            {onSale ? <s>{money(values.was as number)}</s> : null}
          </p>
          {stock ? <span className={`counter-badge counter-badge--${stock.tone}`}>{stock.label}</span> : null}
        </div>
      </div>

      <div className="counter-checklist">
        <div className="counter-checklist__head">
          <span>Listing quality</span>
          <span className="counter-num">
            {score}/{checklist.length}
          </span>
        </div>
        <div className="counter-checklist__bar" aria-hidden>
          <span style={{ width: `${(score / checklist.length) * 100}%` }} />
        </div>
        <ul>
          {checklist.map((item) => (
            <li key={item.label} className={item.done ? 'is-done' : undefined}>
              <span aria-hidden>{item.done ? '✓' : '○'}</span>
              {item.label}
              <span className="sr-only">{item.done ? ' (done)' : ' (missing)'}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
