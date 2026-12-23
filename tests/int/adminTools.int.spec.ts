import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { createStoreEndpoint } from '@/endpoints/createStore'
import { customersFrom, searchCustomers, type CustomerOrder } from '@/lib/customers'
import { parseNewStore } from '@/lib/newStore'
import { endSale, startSale } from '@/lib/salePrice'
import { change, salesReport, type SalesOrder } from '@/lib/salesReport'
import { dayKey, lastDays, zoneFor } from '@/lib/storeTime'
import type { User } from '@/payload-types'
import { getTestPayload, unique } from './helpers'

const now = new Date('2026-12-22T21:00:00Z')

describe('store time', () => {
  it('uses the calendar of the place the store sells in', () => {
    expect(dayKey(now, zoneFor('AED'))).toBe('2026-12-23')
    expect(dayKey(now, zoneFor('USD'))).toBe('2026-12-22')
    expect(zoneFor('XXX')).toBe('UTC')
  })

  it('never repeats or skips a day when the clocks change', () => {
    const days = lastDays(10, new Date('2026-11-05T12:00:00Z'), 'America/New_York')
    expect(days[0]).toBe('2026-10-27')
    expect(new Set(days).size).toBe(10)
  })
})

describe('sales report', () => {
  const order = (data: Partial<SalesOrder> = {}): SalesOrder => ({
    total: 100,
    status: 'delivered',
    paymentMethod: 'cod',
    paymentStatus: 'not_required',
    createdAt: now.toISOString(),
    items: [{ product: 7, title: 'Tote', quantity: 2, unitPrice: 50, lineTotal: 100 }],
    ...data,
  })

  it('counts real sales only and compares with the period before', () => {
    const report = salesReport(
      [
        order(),
        order({ total: 50, createdAt: '2026-12-13T09:00:00Z' }),
        order({ status: 'cancelled' }),
        order({ paymentStatus: 'refunded' }),
        order({ paymentMethod: 'ziina', status: 'pending', paymentStatus: 'awaiting_payment' }),
      ],
      7,
      now,
      'Asia/Dubai',
    )
    expect(report.now).toEqual({ sales: 100, orders: 1 })
    expect(report.before).toEqual({ sales: 50, orders: 1 })
    expect(report.days.at(-1)).toMatchObject({ date: '2026-12-23', sales: 100 })
    expect(report.topProducts).toEqual([{ id: 7, title: 'Tote', units: 2, sales: 100 }])
    expect(change(100, 50)).toBe(100)
    expect(change(100, 0)).toBeNull()
  })
})

describe('customers', () => {
  const order = (data: Partial<CustomerOrder>): CustomerOrder => ({
    id: 1,
    orderNumber: 'A-1',
    customerName: 'Sara Ahmed',
    phone: '+971 50 123 1000',
    email: null,
    address: 'Villa 1',
    city: 'Dubai',
    country: 'United Arab Emirates',
    total: 100,
    currency: 'AED',
    status: 'delivered',
    paymentMethod: 'cod',
    paymentStatus: 'not_required',
    createdAt: '2026-12-01T00:00:00Z',
    tenant: 1,
    ...data,
  })

  it('groups orders by phone number within one store', () => {
    const people = customersFrom([
      order({ id: 1, email: 'sara@example.com' }),
      order({ id: 2, phone: '0501231000', city: 'Sharjah', createdAt: '2026-12-10T00:00:00Z' }),
      order({ id: 3, status: 'cancelled' }),
      order({ id: 4, tenant: 2 }),
    ])
    expect(people).toHaveLength(2)
    expect(people[0]).toMatchObject({ city: 'Sharjah', email: 'sara@example.com', spent: 200 })
    expect(people[0].orders.map(({ id }) => id)).toEqual([2, 1, 3])
    expect(searchCustomers(people, 'sharjah')).toHaveLength(1)
    expect(searchCustomers(people, '1231')).toHaveLength(2)
    expect(searchCustomers(people, 'nobody')).toHaveLength(0)
  })
})

describe('sale prices', () => {
  it('takes the discount off the full price every time', () => {
    const once = startSale({ price: 200 }, 25)
    expect(once).toEqual({ price: 150, compareAtPrice: 200 })
    expect(startSale(once, 50)).toEqual({ price: 100, compareAtPrice: 200 })
    expect(endSale(once)).toEqual({ price: 200, compareAtPrice: null })
    expect(endSale({ price: 80 })).toEqual({ price: 80, compareAtPrice: null })
  })
})

describe('new store', () => {
  let payload: Payload
  let owner: User
  const setUp = async (user: User | null, body: unknown) => {
    const req = await createLocalReq({ user: user ?? undefined }, payload)
    req.json = async () => body
    const response = await createStoreEndpoint.handler(req)
    return { status: response.status, body: await response.json() }
  }

  beforeAll(async () => {
    payload = await getTestPayload()
    owner = (await payload.find({ collection: 'users', where: { email: { equals: 'owner@example.com' } } })).docs[0] as User
  })

  it('fills in an address and drops repeated or empty categories', () => {
    const { input, errors } = parseNewStore({ name: ' Shoes by Emaan ', categories: ['Heels', 'heels', ' ', 4], palette: 99, preset: 'toString', country: 'constructor' })
    expect(errors).toEqual({})
    expect(input).toMatchObject({ name: 'Shoes by Emaan', slug: 'shoes-by-emaan', categories: ['heels'], palette: null, preset: 'classic', country: 'AE' })
    expect(Object.keys(parseNewStore({ shippingFee: '-1', freeShippingThreshold: 'x' }).errors).sort()).toEqual(['freeShippingThreshold', 'name', 'shippingFee', 'slug'])
  })

  it('creates the store, its categories and a published home page', async () => {
    const slug = unique('new-store')
    const { status, body } = await setUp(owner, { name: 'New store', slug, tagline: 'Made to last', country: 'PK', preset: 'noir', categories: ['Bags', 'Belts'], shippingFee: 250 })
    expect(status).toBe(200)
    const tenant = await payload.findByID({ collection: 'tenants', id: body.id })
    expect(tenant).toMatchObject({ slug, currency: 'PKR', preset: 'noir', shippingFee: 250, codEnabled: true })
    const own = { tenant: { equals: body.id } }
    expect((await payload.count({ collection: 'categories', where: own })).totalDocs).toBe(2)
    const { docs } = await payload.find({ collection: 'pages', where: own })
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ slug: 'home', _status: 'published' })

    const again = await setUp(owner, { name: 'New store', slug })
    expect(again.status).toBe(409)
    expect(again.body.fields.slug).toMatch(/already/)
  })

  it('is for super admins only', async () => {
    const tenant = await payload.create({ collection: 'tenants', data: { name: 'Shop', slug: unique('shop'), currency: 'AED' } })
    const admin = await payload.create({
      collection: 'users',
      data: { email: `${unique('admin')}@example.com`, password: 'local-test-password', roles: ['store-admin'], tenants: [{ tenant: tenant.id }] },
    })
    const slug = unique('blocked')
    expect((await setUp(admin as User, { name: 'Blocked', slug })).status).toBe(403)
    expect((await setUp(null, { name: 'Blocked', slug })).status).toBe(403)
    expect((await payload.count({ collection: 'tenants', where: { slug: { equals: slug } } })).totalDocs).toBe(0)
  })
})
