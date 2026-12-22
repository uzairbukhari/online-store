import Link from 'next/link'
import type { DefaultServerCellComponentProps } from 'payload'
import type { Payload } from 'payload'
import { cache } from 'react'

import { formatMoney } from '@/lib/money'
import type { Media, Tenant } from '@/payload-types'

// List-view cells. They render on the server, so they can look up the store's currency.

const storeMoney = cache(async (payload: Payload, tenantId: number) => {
  const tenant = (await payload
    .findByID({ collection: 'tenants', id: tenantId, depth: 0, select: { currency: true, locale: true } })
    .catch(() => null)) as Pick<Tenant, 'currency' | 'locale'> | null
  return { currency: tenant?.currency ?? 'USD', locale: tenant?.locale ?? 'en-US' }
})

const idOf = (value: unknown): number | null =>
  typeof value === 'number' ? value : value && typeof value === 'object' && 'id' in value ? Number(value.id) : null

export async function PriceCell({ cellData, rowData, payload }: DefaultServerCellComponentProps) {
  if (typeof cellData !== 'number') return <span className="counter-cell-muted">—</span>
  const tenantId = idOf(rowData.tenant)
  const { currency, locale } = tenantId ? await storeMoney(payload, tenantId) : { currency: 'USD', locale: 'en-US' }
  return <span className="counter-num">{formatMoney(cellData, currency, locale)}</span>
}

// Orders carry their own currency.
export function OrderMoneyCell({ cellData, rowData }: DefaultServerCellComponentProps) {
  if (typeof cellData !== 'number') return <span className="counter-cell-muted">—</span>
  return <span className="counter-num">{formatMoney(cellData, String(rowData.currency ?? 'USD'))}</span>
}

const PAYMENT: Record<string, { label: string; tone: string }> = {
  not_required: { label: 'On delivery', tone: 'muted' },
  awaiting_payment: { label: 'Waiting', tone: 'warn' },
  paid: { label: 'Paid', tone: 'good' },
  failed: { label: 'Failed', tone: 'bad' },
  refunded: { label: 'Refunded', tone: 'muted' },
}

export function PaymentCell({ cellData }: DefaultServerCellComponentProps) {
  const payment = PAYMENT[String(cellData)] ?? PAYMENT.not_required
  return <span className={`counter-badge counter-badge--${payment.tone}`}>{payment.label}</span>
}

const REVIEW: Record<string, { label: string; tone: string }> = {
  approved: { label: 'Showing', tone: 'good' },
  pending: { label: 'Waiting for approval', tone: 'new' },
  hidden: { label: 'Hidden', tone: 'muted' },
}

export function ReviewStatusCell({ cellData }: DefaultServerCellComponentProps) {
  const review = REVIEW[String(cellData)] ?? REVIEW.hidden
  return <span className={`counter-badge counter-badge--${review.tone}`}>{review.label}</span>
}

export function RatingCell({ cellData }: DefaultServerCellComponentProps) {
  const stars = Math.min(Math.max(Math.round(Number(cellData) || 0), 0), 5)
  return (
    <span className="counter-stars" role="img" aria-label={`${stars} out of 5 stars`}>
      {'★'.repeat(stars)}
      <span>{'★'.repeat(5 - stars)}</span>
    </span>
  )
}

// The name opens the product too, not only its photo.
export function TitleCell({ cellData, payload, collectionSlug, rowData }: DefaultServerCellComponentProps) {
  return <Link href={`${payload.config.routes.admin}/collections/${collectionSlug}/${rowData.id}`}>{String(cellData ?? 'Untitled')}</Link>
}

// First product photo as a small thumbnail.
export async function ThumbCell({ cellData, payload, link, linkURL, collectionSlug, rowData }: DefaultServerCellComponentProps) {
  const first = Array.isArray(cellData) ? cellData[0] : cellData
  const id = idOf(first)
  const media = (
    first && typeof first === 'object' && 'url' in first
      ? first
      : id
        ? await payload.findByID({ collection: 'media', id, depth: 0 }).catch(() => null)
        : null
  ) as Media | null
  const src = media?.sizes?.thumbnail?.url ?? media?.url
  const thumb = src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="counter-thumb" src={src} alt={media?.alt ?? ''} loading="lazy" />
  ) : (
    <span className="counter-thumb counter-thumb--empty" aria-label="No photo" />
  )
  // The first column is the row's link to the document; custom cells have to draw that link themselves.
  if (!link) return thumb
  const href = linkURL ?? `${payload.config.routes.admin}/collections/${collectionSlug}/${(rowData as { id: number | string }).id}`
  return <Link href={href}>{thumb}</Link>
}
