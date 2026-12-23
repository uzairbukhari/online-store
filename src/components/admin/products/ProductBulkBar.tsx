'use client'

import { useState } from 'react'

import { endSale, startSale } from '@/lib/salePrice'
import type { Product } from '@/payload-types'
import { useBulk } from '../ui/useBulk'

type Row = Pick<Product, 'id' | 'price' | 'compareAtPrice' | 'status'>

const products = (count: number) => `${count} ${count === 1 ? 'product' : 'products'}`

// Publish, hide or put the ticked products on sale in one go.
export function ProductBulkBar({ products: rows }: { products: Row[] }) {
  const { ids, busy, run, clear } = useBulk('products')
  const [pricing, setPricing] = useState(false)
  const [percent, setPercent] = useState('20')
  if (!ids.length) return null

  const chosen = rows.filter((row) => ids.includes(row.id))
  const drafts = chosen.filter((row) => row.status === 'draft')
  const live = chosen.filter((row) => row.status === 'published')
  const onSale = chosen.filter((row) => row.compareAtPrice)
  const off = Number(percent)
  const valid = off >= 1 && off <= 90

  return (
    <div className="counter-bulk" role="region" aria-label="Selected products">
      <span className="counter-bulk__count" role="status">
        {ids.length} selected
      </span>
      {pricing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (!valid) return
            void run(
              chosen.map((row) => ({ id: row.id, data: startSale(row, off) })),
              (count) => `${products(count)} now ${off}% off`,
            ).then(() => setPricing(false))
          }}
        >
          <label htmlFor="bulk-percent">Take off</label>
          <input id="bulk-percent" type="number" inputMode="numeric" min={1} max={90} required autoFocus value={percent} onChange={(event) => setPercent(event.target.value)} />
          %
          <button type="submit" disabled={busy || !valid}>
            Apply
          </button>
          <button type="button" disabled={busy} onClick={() => setPricing(false)}>
            Back
          </button>
        </form>
      ) : (
        <>
          {drafts.length ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(drafts.map(({ id }) => ({ id, data: { status: 'published' } })), (count) => `${products(count)} now live`)}
            >
              Publish{drafts.length < ids.length ? ` (${drafts.length})` : ''}
            </button>
          ) : null}
          {live.length ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(live.map(({ id }) => ({ id, data: { status: 'draft' } })), (count) => `${products(count)} hidden from the store`)}
            >
              Hide{live.length < ids.length ? ` (${live.length})` : ''}
            </button>
          ) : null}
          <button type="button" disabled={busy} onClick={() => setPricing(true)}>
            Put on sale
          </button>
          {onSale.length ? (
            <button type="button" disabled={busy} onClick={() => run(onSale.map((row) => ({ id: row.id, data: endSale(row) })), (count) => `Sale ended for ${products(count)}`)}>
              End sale{onSale.length < ids.length ? ` (${onSale.length})` : ''}
            </button>
          ) : null}
          <span className="counter-bulk__sep" />
          <button type="button" disabled={busy} onClick={clear}>
            Clear
          </button>
        </>
      )}
    </div>
  )
}
