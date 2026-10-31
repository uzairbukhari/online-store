'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

// Small inline edits on the dashboard. They go through the REST API, so the usual access rules apply.
const patch = async (collection: string, id: number, data: Record<string, unknown>) => {
  const response = await fetch(`/api/${collection}/${id}?depth=0`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.errors?.[0]?.message ?? 'Could not save')
  }
}

export function ConfirmOrderButton({ id }: { id: number }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  return (
    <button
      type="button"
      className="counter-btn counter-btn--small counter-btn--primary"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await patch('orders', id, { status: 'confirmed' })
          toast.success('Order confirmed')
          router.refresh()
        } catch (error) {
          toast.error((error as Error).message)
          setBusy(false)
        }
      }}
    >
      {busy ? '…' : 'Confirm'}
    </button>
  )
}

export function StockStepper({ id, stock }: { id: number; stock: number }) {
  const router = useRouter()
  const [value, setValue] = useState(stock)
  const [busy, setBusy] = useState(false)
  const dirty = value !== stock

  const save = async () => {
    setBusy(true)
    try {
      await patch('products', id, { stock: value })
      toast.success('Stock updated')
      router.refresh()
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="counter-stepper">
      <button type="button" aria-label="One less" disabled={busy || value <= 0} onClick={() => setValue((v) => Math.max(0, v - 1))}>
        −
      </button>
      <span className={`counter-stepper__value counter-num${value === 0 ? ' counter-stepper__value--out' : ''}`} aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label="One more" disabled={busy} onClick={() => setValue((v) => v + 1)}>
        +
      </button>
      {dirty ? (
        <button type="button" className="counter-stepper__save" disabled={busy} onClick={save}>
          {busy ? '…' : 'Save'}
        </button>
      ) : null}
    </span>
  )
}
