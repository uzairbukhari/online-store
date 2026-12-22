'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import { ORDER_LABEL, type OrderStatus } from '@/lib/orderStatus'
import type { Order } from '@/payload-types'
import { getJSON, patch } from '../lib/api'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'
import { OrderActions, OrderReceipt, OrderSteps, useLocalTime, type ReceiptOrder } from './OrderReceipt'
import { PEEK_EVENT } from './peek'

function ReceiptSkeleton() {
  return (
    <div role="status" aria-label="Loading the order" style={{ display: 'grid', gap: 12 }}>
      <div className="counter-skeleton" style={{ height: 34 }} />
      <div className="counter-skeleton" style={{ height: 210 }} />
      <div className="counter-skeleton" style={{ height: 190 }} />
    </div>
  )
}

// Slide-over with the whole order. J and K walk through the orders in the list behind it.
export function OrderPeek({ ids }: { ids: number[] }) {
  const router = useRouter()
  const [id, setId] = useState<number | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const placed = useLocalTime(order?.createdAt)
  const index = id === null ? -1 : ids.indexOf(id)

  useEffect(() => {
    const show = (event: Event) => setId(Number((event as CustomEvent).detail))
    window.addEventListener(PEEK_EVENT, show)
    return () => window.removeEventListener(PEEK_EVENT, show)
  }, [])

  const load = useCallback((orderId: number, signal?: AbortSignal) => {
    setFailed(false)
    return getJSON<Order>(`/api/orders/${orderId}?depth=0`, signal)
      .then(setOrder)
      .catch(() => !signal?.aborted && setFailed(true))
  }, [])

  useEffect(() => {
    if (id === null) return
    const controller = new AbortController()
    setOrder(null)
    void load(id, controller.signal)
    return () => controller.abort()
  }, [id, load])

  useEffect(() => {
    if (index < 0) return
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const next = event.key === 'j' ? ids[index + 1] : event.key === 'k' ? ids[index - 1] : undefined
      if (next !== undefined) setId(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ids, index])

  const moveTo = async (status: OrderStatus) => {
    if (!order) return
    const before = order
    setSaving(true)
    setOrder({ ...order, status })
    try {
      await patch('orders', order.id, { status })
      toast.success(`Order ${order.orderNumber} is now ${ORDER_LABEL[status].toLowerCase()}`)
      router.refresh()
    } catch (error) {
      setOrder(before)
      toast.error((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={id !== null}
      onClose={() => setId(null)}
      title={order ? `Order ${order.orderNumber}` : 'Order'}
      tools={
        <>
          <button type="button" className="counter-btn counter-btn--ghost counter-btn--icon" aria-label="Previous order" title="Previous (K)" disabled={index <= 0} onClick={() => setId(ids[index - 1])}>
            <Icon name="left" />
          </button>
          <button type="button" className="counter-btn counter-btn--ghost counter-btn--icon" aria-label="Next order" title="Next (J)" disabled={index < 0 || index >= ids.length - 1} onClick={() => setId(ids[index + 1])}>
            <Icon name="right" />
          </button>
        </>
      }
      footer={order ? <OrderActions order={order as ReceiptOrder} saving={saving} onMove={moveTo} /> : null}
    >
      {failed ? (
        <div className="counter-empty">
          <p className="counter-empty__title">The order could not be loaded</p>
          <button type="button" className="counter-btn" onClick={() => id !== null && load(id)}>
            Try again
          </button>
        </div>
      ) : order ? (
        <div className="counter-order">
          <p className="counter-order__meta">
            Placed {placed} · <a href={`/admin/collections/orders/${order.id}`}>Open full page</a>
          </p>
          <OrderSteps status={order.status as OrderStatus} />
          <OrderReceipt order={order as ReceiptOrder} />
        </div>
      ) : (
        <ReceiptSkeleton />
      )}
    </Drawer>
  )
}
