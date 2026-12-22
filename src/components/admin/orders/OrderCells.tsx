'use client'

import { toast } from '@payloadcms/ui'
import type { DefaultCellComponentProps } from 'payload'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { ORDER_LABEL, ORDER_TONE, type OrderStatus } from '@/lib/orderStatus'
import { patch } from '../lib/api'
import { Icon } from '../ui/Icon'
import { peekOrder } from './peek'

// A plain click opens the slide-over; Ctrl, Cmd or middle click still opens the full page.
export function OrderNumberCell({ cellData, rowData }: DefaultCellComponentProps) {
  return (
    <a
      className="counter-order-link"
      href={`/admin/collections/orders/${rowData.id}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return
        event.preventDefault()
        peekOrder(rowData.id)
      }}
    >
      {String(cellData ?? '')}
    </a>
  )
}

// Change the status without leaving the list. It shows the new status at once and goes back if saving fails.
export function OrderStatusCell({ cellData, rowData }: DefaultCellComponentProps) {
  const router = useRouter()
  const saved = (cellData ?? 'pending') as OrderStatus
  const [status, setStatus] = useState(saved)
  const [busy, setBusy] = useState(false)
  useEffect(() => setStatus(saved), [saved])

  const change = async (next: OrderStatus) => {
    if (next === 'cancelled' && !window.confirm('Cancel this order? Its items go back into stock.')) return
    setStatus(next)
    setBusy(true)
    try {
      await patch('orders', rowData.id, { status: next })
      toast.success(`Order ${rowData.orderNumber ?? ''} is now ${ORDER_LABEL[next].toLowerCase()}`)
      router.refresh()
    } catch (error) {
      setStatus(saved)
      toast.error((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="counter-pill-select" aria-busy={busy}>
      <span className={`counter-badge counter-badge--${ORDER_TONE[status]}`}>{ORDER_LABEL[status]}</span>
      <Icon name="down" size={10} />
      <select aria-label={`Status of order ${rowData.orderNumber ?? ''}`} value={status} disabled={busy} onChange={(event) => change(event.target.value as OrderStatus)}>
        {Object.entries(ORDER_LABEL).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </span>
  )
}
