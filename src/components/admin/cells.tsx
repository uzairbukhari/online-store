import Link from 'next/link'
import type { DefaultServerCellComponentProps } from 'payload'
import type { Payload } from 'payload'
import { cache } from 'react'

import { formatMoney } from '@/lib/money'
import type { Media, Tenant } from '@/payload-types'

// List-view cells. They render on the server, so they can look up the store's currency.

const LOW_STOCK = 3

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

export function StockCell({ cellData }: DefaultServerCellComponentProps) {
  if (typeof cellData !== 'number') return <span className="counter-badge">Unlimited</span>
  const tone = cellData === 0 ? 'bad' : cellData <= LOW_STOCK ? 'warn' : 'good'
  const label = cellData === 0 ? 'Sold out' : cellData <= LOW_STOCK ? `${cellData} left` : `${cellData} in stock`
  return <span className={`counter-badge counter-badge--${tone}`}>{label}</span>
}

const STATUS_TONE: Record<string, string> = {
  pending: 'warn',
  confirmed: 'info',
  shipped: 'info',
  delivered: 'good',
  cancelled: 'muted',
  draft: 'muted',
  published: 'good',
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'New',
  draft: 'Draft',
  published: 'Live',
}

export function StatusCell({ cellData }: DefaultServerCellComponentProps) {
  const value = String(cellData ?? '')
  const label = STATUS_LABEL[value] ?? value.charAt(0).toUpperCase() + value.slice(1)
  return <span className={`counter-badge counter-badge--${STATUS_TONE[value] ?? 'muted'}`}>{label}</span>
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
