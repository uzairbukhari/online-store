import type { Order } from '@/payload-types'
import { awaitingCard } from './orderStatus'
import { roundMoney } from './money'
import { DAY, dayKey, lastDays } from './storeTime'

export const RANGES = [7, 30, 90] as const
export type Range = (typeof RANGES)[number]

export const parseRange = (value: unknown): Range => RANGES.find((range) => String(range) === String(value)) ?? 30

export type SalesOrder = Pick<Order, 'total' | 'status' | 'createdAt' | 'paymentMethod' | 'paymentStatus' | 'items'>
export type SalesDay = { date: string; sales: number; orders: number; was: { date: string; sales: number; orders: number } }

// A sale is any order that was not cancelled, refunded or left unpaid at the card step.
export const countsAsSale = (order: SalesOrder) =>
  order.status !== 'cancelled' && order.paymentStatus !== 'refunded' && !awaitingCard(order)

// How far back to load orders: this period, the one before it, and a day of slack for time zones.
export const reportStart = (range: Range, now: Date) => new Date(now.getTime() - (range * 2 + 1) * DAY)

export const salesReport = (orders: SalesOrder[], range: Range, now: Date, zone: string) => {
  const keys = lastDays(range * 2, now, zone)
  const totals = new Map(keys.map((date) => [date, { date, sales: 0, orders: 0 }]))
  const current = new Set(keys.slice(range))
  const products = new Map<string, { title: string; id: number | null; units: number; sales: number }>()

  for (const order of orders) {
    if (!countsAsSale(order)) continue
    const key = dayKey(new Date(order.createdAt), zone)
    const day = totals.get(key)
    if (!day) continue
    day.sales = roundMoney(day.sales + order.total)
    day.orders += 1
    if (!current.has(key)) continue
    for (const item of order.items ?? []) {
      const id = item.product && typeof item.product === 'object' ? item.product.id : (item.product ?? null)
      const entry = products.get(String(id ?? item.title)) ?? { title: item.title, id, units: 0, sales: 0 }
      entry.units += item.quantity
      entry.sales = roundMoney(entry.sales + item.lineTotal)
      products.set(String(id ?? item.title), entry)
    }
  }

  const all = [...totals.values()]
  const days: SalesDay[] = all.slice(range).map((day, index) => ({ ...day, was: all[index] }))
  const sum = (list: { sales: number; orders: number }[]) => ({
    sales: roundMoney(list.reduce((total, day) => total + day.sales, 0)),
    orders: list.reduce((total, day) => total + day.orders, 0),
  })
  return {
    days,
    now: sum(all.slice(range)),
    before: sum(all.slice(0, range)),
    topProducts: [...products.values()].sort((a, b) => b.sales - a.sales).slice(0, 5),
  }
}

// Change against the period before, in whole percent. Null when there is nothing to compare with.
export const change = (value: number, before: number) => (before > 0 ? Math.round(((value - before) / before) * 100) : null)
