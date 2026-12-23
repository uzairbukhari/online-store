'use client'

import { NEXT_STEP, ORDER_LABEL, type OrderStatus } from '@/lib/orderStatus'
import { useBulk } from '../ui/useBulk'
import { slipsHref } from './OrderReceipt'

// Move the ticked orders one step on. Only orders that are at the step before are changed.
export function OrderBulkBar({ statuses }: { statuses: Record<string, OrderStatus> }) {
  const { ids, busy, run, clear } = useBulk('orders')
  if (!ids.length) return null

  const steps = (Object.entries(NEXT_STEP) as [OrderStatus, { to: OrderStatus; label: string }][])
    .map(([from, step]) => ({ ...step, ids: ids.filter((id) => statuses[id] === from) }))
    .filter((step) => step.ids.length)

  return (
    <div className="counter-bulk" role="region" aria-label="Selected orders">
      <span className="counter-bulk__count" role="status">
        {ids.length} selected
      </span>
      {steps.map((step) => (
        <button
          key={step.to}
          type="button"
          disabled={busy}
          onClick={() =>
            run(
              step.ids.map((id) => ({ id, data: { status: step.to } })),
              (count) => `${count} ${count === 1 ? 'order' : 'orders'} now ${ORDER_LABEL[step.to].toLowerCase()}`,
            )
          }
        >
          {step.label.replace(' order', '')}
          {step.ids.length < ids.length ? ` (${step.ids.length})` : ''}
        </button>
      ))}
      <a href={slipsHref(ids)} target="_blank" rel="noopener">
        Print slips
      </a>
      <span className="counter-bulk__sep" />
      <button type="button" disabled={busy} onClick={clear}>
        Clear
      </button>
    </div>
  )
}
