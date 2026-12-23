import type { Where } from 'payload'

import { LOW_STOCK } from '@/lib/stock'

// Orders that need someone to call the customer: new, and not stuck at an unpaid card step.
export const toConfirm: Where = {
  and: [{ status: { equals: 'pending' } }, { paymentStatus: { not_in: ['awaiting_payment', 'failed'] } }],
}

export const unpaidCard: Where = {
  and: [{ status: { equals: 'pending' } }, { paymentStatus: { in: ['awaiting_payment', 'failed'] } }],
}

// Live products that need restocking, sold-out ones included.
export const lowOnStock: Where = {
  and: [{ status: { equals: 'published' } }, { stock: { less_than_equal: LOW_STOCK } }],
}

// Payload's filter builder only understands filters shaped as or > and, so ready-made views use that shape too.
export const tabWhere = (condition: Where): Where => ({ or: [{ and: condition.and ?? [condition] }] })

// Turns a where clause into the query string Payload's lists and REST API read.
export const whereQuery = (value: unknown, prefix = 'where'): string =>
  Array.isArray(value) && value.every((item) => typeof item !== 'object')
    ? `${encodeURIComponent(prefix)}=${encodeURIComponent(value.join(','))}`
    : value && typeof value === 'object'
      ? Object.entries(value)
          .map(([key, inner]) => whereQuery(inner, `${prefix}[${key}]`))
          .filter(Boolean)
          .join('&')
      : `${encodeURIComponent(prefix)}=${encodeURIComponent(String(value))}`
