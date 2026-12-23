'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import type { DefaultCellComponentProps } from 'payload'
import { useEffect, useState } from 'react'

import { LOW_STOCK } from '@/lib/stock'
import { patch } from '../lib/api'

const asText = (stock: unknown) => (typeof stock === 'number' ? String(stock) : '')

// Type a new number and press Enter, or leave the box. Empty means unlimited.
export function StockEditCell({ cellData, rowData }: DefaultCellComponentProps) {
  const router = useRouter()
  const saved = asText(cellData)
  const [value, setValue] = useState(saved)
  const [busy, setBusy] = useState(false)
  useEffect(() => setValue(saved), [saved])

  const save = async () => {
    const text = value.trim()
    if (text === saved) return
    if (text && !/^\d+$/.test(text)) {
      toast.error('Stock must be a whole number, or empty for unlimited')
      return setValue(saved)
    }
    setBusy(true)
    try {
      await patch('products', rowData.id, { stock: text ? Number(text) : null })
      toast.success('Stock updated')
      router.refresh()
    } catch (error) {
      setValue(saved)
      toast.error((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const stock = value.trim() === '' ? null : Number(value)
  return (
    <span className="counter-stock-edit" aria-busy={busy}>
      <input
        inputMode="numeric"
        placeholder="Unlimited"
        aria-label={`Stock of ${rowData.title ?? 'product'}`}
        value={value}
        disabled={busy}
        onChange={(event) => setValue(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'Escape') setValue(saved)
        }}
      />
      {stock === 0 ? (
        <span className="counter-badge counter-badge--bad">Sold out</span>
      ) : stock !== null && stock <= LOW_STOCK ? (
        <span className="counter-badge counter-badge--warn">Low</span>
      ) : null}
    </span>
  )
}

// Live or hidden, switched from the list.
export function LiveCell({ cellData, rowData }: DefaultCellComponentProps) {
  const router = useRouter()
  const saved = cellData === 'published'
  const [live, setLive] = useState(saved)
  const [busy, setBusy] = useState(false)
  useEffect(() => setLive(saved), [saved])

  const toggle = async () => {
    setLive(!live)
    setBusy(true)
    try {
      await patch('products', rowData.id, { status: live ? 'draft' : 'published' })
      toast.success(live ? 'Hidden from the store' : 'Now live in the store')
      router.refresh()
    } catch (error) {
      setLive(live)
      toast.error((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button type="button" role="switch" className="counter-switch" aria-checked={live} aria-label={`${rowData.title ?? 'Product'} is live`} disabled={busy} onClick={toggle}>
      <span />
      {live ? 'Live' : 'Draft'}
    </button>
  )
}
