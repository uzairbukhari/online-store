import { createLocalReq, type Payload } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import { OrderError, placeCodOrder, type CustomerInput } from '@/lib/orders'
import { resolveTenantByHost } from '@/lib/tenant'
import { assertPublicHttpsUrl, downloadImage, isPrivateAddress, mcpTools, publicOnlyLookup, sniffImageType } from '@/mcp/tools'
import type { Product, Tenant, User } from '@/payload-types'
import { getTestPayload, unique } from './helpers'

let payload: Payload
let store: Tenant
let otherStore: Tenant
let dress: Product
let draft: Product
let foreign: Product

const customer: CustomerInput = {
  customerName: 'Ayesha Khan',
  phone: '+92 300 1234567',
  email: 'ayesha@example.com',
  address: 'House 1, Street 2',
  city: 'Lahore',
  country: 'Pakistan',
}

const createStore = (overrides: Partial<Tenant> = {}) =>
  payload.create({
    collection: 'tenants',
    data: {
      name: 'Test Store',
      slug: unique('store'),
      currency: 'PKR',
      codEnabled: true,
      shippingFee: 250,
      codFee: 50,
      freeShippingThreshold: 10000,
      ...overrides,
    },
  }) as Promise<Tenant>

const createProduct = (tenant: Tenant, data: Partial<Product> = {}) =>
  payload.create({
    collection: 'products',
    data: { tenant: tenant.id, title: unique('Product'), price: 1000, status: 'published', ...data },
  }) as Promise<Product>

describe('store', () => {
  beforeAll(async () => {
    payload = await getTestPayload()
    store = await createStore({ domains: [{ domain: 'shop.example.com' }] })
    otherStore = await createStore()
    dress = await createProduct(store, {
      title: 'Silk Dress',
      price: 4000,
      stock: 3,
      sizes: [{ value: 'S' }, { value: 'M' }],
      colors: [{ name: 'Red' }],
    })
    draft = await createProduct(store, { status: 'draft' })
    foreign = await createProduct(otherStore)
  })

  describe('resolveTenantByHost', () => {
    it('matches a configured domain, ignoring port and www', async () => {
      expect((await resolveTenantByHost(payload, 'www.shop.example.com:443', ''))?.id).toBe(store.id)
    })

    it('matches <slug>.localhost', async () => {
      expect((await resolveTenantByHost(payload, `${otherStore.slug}.localhost:3000`, ''))?.id).toBe(otherStore.id)
    })

    it('refuses a domain already owned by another store', async () => {
      await expect(createStore({ domains: [{ domain: 'WWW.Shop.Example.com' }] })).rejects.toThrow(/invalid: domains/)
    })

    it('falls back to the default slug, else null', async () => {
      expect((await resolveTenantByHost(payload, 'unknown.test', store.slug))?.id).toBe(store.id)
      expect(await resolveTenantByHost(payload, 'unknown.test', '')).toBeNull()
    })
  })

  describe('placeCodOrder', () => {
    it('prices from the database and adds shipping and COD fee', async () => {
      const order = await placeCodOrder({
        payload,
        tenant: store,
        customer,
        lines: [{ productId: dress.id, quantity: 2, size: 'M', color: 'Red' }],
      })

      expect(order.paymentMethod).toBe('cod')
      expect(order.subtotal).toBe(8000)
      expect(order.shippingFee).toBe(250)
      expect(order.codFee).toBe(50)
      expect(order.total).toBe(8300)
      expect(order.items?.[0]).toMatchObject({ title: 'Silk Dress', unitPrice: 4000, quantity: 2, size: 'M' })
      expect(order.accessToken).toMatch(/^[0-9a-f]{32}$/)

      const updated = await payload.findByID({ collection: 'products', id: dress.id })
      expect(updated.stock).toBe(1)
    })

    it('ships free at the threshold', async () => {
      const bag = await createProduct(store, { price: 10000 })
      const order = await placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: bag.id, quantity: 1 }] })
      expect(order.shippingFee).toBe(0)
      expect(order.total).toBe(10050)
    })

    it('rejects more than the stock left', async () => {
      await expect(
        placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: dress.id, quantity: 2, size: 'S', color: 'Red' }] }),
      ).rejects.toThrow('Only 1 of Silk Dress left')
    })

    it('sells the last unit to only one of two simultaneous orders', async () => {
      const last = await createProduct(store, { stock: 1 })
      const attempt = () => placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: last.id, quantity: 1 }] })
      const results = await Promise.allSettled([attempt(), attempt()])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      expect(results.find((result) => result.status === 'rejected')).toMatchObject({ reason: expect.objectContaining({ message: expect.stringMatching(/sold out/) }) })
      expect((await payload.findByID({ collection: 'products', id: last.id })).stock).toBe(0)
    })

    it('rejects drafts and products from another store', async () => {
      for (const product of [draft, foreign]) {
        await expect(
          placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: product.id, quantity: 1 }] }),
        ).rejects.toBeInstanceOf(OrderError)
      }
    })

    it('requires a valid size and color', async () => {
      await expect(
        placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: dress.id, quantity: 1, size: 'XXL', color: 'Red' }] }),
      ).rejects.toThrow('Choose a size')
    })

    it('validates customer details', async () => {
      const bag = await createProduct(store)
      await expect(
        placeCodOrder({ payload, tenant: store, customer: { ...customer, phone: 'call me' }, lines: [{ productId: bag.id, quantity: 1 }] }),
      ).rejects.toThrow('Phone number looks invalid')
    })

    it('refuses when cash on delivery is off', async () => {
      const closed = await createStore({ codEnabled: false })
      const product = await createProduct(closed)
      await expect(
        placeCodOrder({ payload, tenant: closed, customer, lines: [{ productId: product.id, quantity: 1 }] }),
      ).rejects.toThrow('Cash on delivery is not available')
    })
  })

  describe('cancelling orders', () => {
    const stockOf = async (id: number) => (await payload.findByID({ collection: 'products', id, depth: 0 })).stock

    it('puts stock back on cancel and takes it again on reopen', async () => {
      const coat = await createProduct(store, { stock: 5 })
      const order = await placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: coat.id, quantity: 2 }] })
      expect(await stockOf(coat.id)).toBe(3)

      await payload.update({ collection: 'orders', id: order.id, data: { status: 'cancelled' } })
      expect(await stockOf(coat.id)).toBe(5)

      // Cancelling twice must not restock twice.
      await payload.update({ collection: 'orders', id: order.id, data: { status: 'cancelled' } })
      expect(await stockOf(coat.id)).toBe(5)

      await payload.update({ collection: 'orders', id: order.id, data: { status: 'pending' } })
      expect(await stockOf(coat.id)).toBe(3)
    })

    it('refuses to reopen when the stock has sold out meanwhile', async () => {
      const scarf = await createProduct(store, { stock: 1 })
      const order = await placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: scarf.id, quantity: 1 }] })
      await payload.update({ collection: 'orders', id: order.id, data: { status: 'cancelled' } })
      await placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: scarf.id, quantity: 1 }] })

      await expect(
        payload.update({ collection: 'orders', id: order.id, data: { status: 'pending' } }),
      ).rejects.toThrow(/Cannot reopen/)
      expect(await stockOf(scarf.id)).toBe(0)
      expect((await payload.findByID({ collection: 'orders', id: order.id })).status).toBe('cancelled')
    })
  })

  describe('store admin access (what an MCP API key can do)', () => {
    let admin: User

    beforeAll(async () => {
      admin = (await payload.create({
        collection: 'users',
        data: {
          email: `${unique('admin')}@example.com`,
          password: 'local-test-password',
          roles: ['store-admin'],
          tenants: [{ tenant: store.id }],
        },
      })) as User
      // Real requests (and the MCP plugin) tag the user with its auth collection.
      admin = { ...admin, collection: 'users' }
    })

    it('creates a product in its own store without naming the store', async () => {
      const product = await payload.create({
        collection: 'products',
        data: { title: 'Made By Claude Dress', price: 2500, status: 'draft' },
        overrideAccess: false,
        user: admin,
      })
      const tenantId = typeof product.tenant === 'object' ? product.tenant?.id : product.tenant
      expect(tenantId).toBe(store.id)
      expect(product.slug).toBe('made-by-claude-dress')
      expect(product.status).toBe('draft')
    })

    it('cannot see or write another store', async () => {
      const seen = await payload.find({ collection: 'products', overrideAccess: false, user: admin, limit: 100 })
      expect(seen.docs.some((product) => product.id === foreign.id)).toBe(false)

      await expect(
        payload.create({
          collection: 'products',
          data: { title: 'Sneaky', price: 1, status: 'draft', tenant: otherStore.id },
          overrideAccess: false,
          user: admin,
        }),
      ).rejects.toThrow()
    })

    it('cannot add other stores to its own account', async () => {
      await payload.update({
        collection: 'users',
        id: admin.id,
        data: { tenants: [{ tenant: store.id }, { tenant: otherStore.id }] },
        overrideAccess: false,
        user: admin,
      })
      const fresh = await payload.findByID({ collection: 'users', id: admin.id, depth: 0 })
      expect(fresh.tenants?.map((row) => row.tenant)).toEqual([store.id])
    })

    it('cannot change which domains route to its store', async () => {
      await payload.update({
        collection: 'tenants',
        id: store.id,
        data: { domains: [{ domain: 'stolen.example.com' }] },
        overrideAccess: false,
        user: admin,
      })
      const fresh = await payload.findByID({ collection: 'tenants', id: store.id })
      expect(fresh.domains?.map((row) => row.domain)).toEqual(['shop.example.com'])
    })

    it('updates order status but not amounts, and cannot delete orders', async () => {
      const product = await createProduct(store)
      const order = await placeCodOrder({ payload, tenant: store, customer, lines: [{ productId: product.id, quantity: 1 }] })

      const updated = await payload.update({
        collection: 'orders',
        id: order.id,
        data: { status: 'confirmed', total: 1 },
        overrideAccess: false,
        user: admin,
      })
      expect(updated.status).toBe('confirmed')
      expect(updated.total).toBe(order.total)

      await expect(
        payload.delete({ collection: 'orders', id: order.id, overrideAccess: false, user: admin }),
      ).rejects.toThrow()
    })

    it('uploads an image through the MCP base64 tool into its store', async () => {
      const png = (
        await sharp({ create: { width: 8, height: 8, channels: 3, background: '#c0306a' } }).png().toBuffer()
      ).toString('base64')
      const tool = mcpTools.find((candidate) => candidate.name === 'uploadImageBase64')!
      const req = await createLocalReq({ user: admin }, payload)
      const result = await tool.handler(
        { base64: png, filename: 'pixel.png', alt: 'Test pixel' },
        req,
        undefined,
      )
      const text = (await result).content[0].text
      expect(text).toMatch(/Media ID: \d+/)

      const id = Number(text.match(/Media ID: (\d+)/)![1])
      const media = await payload.findByID({ collection: 'media', id })
      const tenantId = typeof media.tenant === 'object' ? media.tenant?.id : media.tenant
      expect(tenantId).toBe(store.id)
    })
  })

  describe('image upload safety', () => {
    it('rejects http, credentials and private hosts', () => {
      expect(() => assertPublicHttpsUrl('http://example.com/a.jpg')).toThrow('https')
      expect(() => assertPublicHttpsUrl('https://user:pw@example.com/a.jpg')).toThrow('credentials')
      expect(() => assertPublicHttpsUrl('https://localhost/a.jpg')).toThrow('public host')
      expect(() => assertPublicHttpsUrl('https://127.0.0.1/a.jpg')).toThrow('public host')
      expect(() => assertPublicHttpsUrl('https://[::1]/a.jpg')).toThrow('public host')
    })

    it('classifies private and public addresses', () => {
      for (const address of ['10.0.0.1', '169.254.169.254', '192.168.1.1', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', '::7f00:1', '64:ff9b::a00:1', '64:ff9b:1::a00:1', 'fec0::1', '2001::1', '2002:a00:1::1', '2001:db8::1']) {
        expect(isPrivateAddress(address), address).toBe(true)
      }
      for (const address of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) {
        expect(isPrivateAddress(address), address).toBe(false)
      }
    })

    it('accepts raster images by their bytes and rejects SVG', () => {
      expect(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
      expect(sniffImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull()
    })

    it('does not download from a private address', async () => {
      await expect(downloadImage('https://127.0.0.1/a.jpg')).rejects.toThrow('public host')
      // Hostnames are checked again at connect time, after DNS resolution.
      const error = await new Promise((resolve) => publicOnlyLookup('localhost', {}, (err) => resolve(err)))
      expect(String(error)).toMatch('public host')
    })
  })
})
