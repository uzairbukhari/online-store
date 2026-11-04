import type { Payload } from 'payload'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { OrderError, placeZiinaOrder, expireUnpaidOrders, markOrderPaid, retryZiinaPayment, settleZiinaOrder, type CustomerInput } from '@/lib/orders'
import { hmacSha256Hex, decryptSecret, encryptSecret, verifyHmacSha256Hex } from '@/lib/secrets'
import { toMinorUnits } from '@/lib/ziina'
import { processZiinaWebhook } from '@/lib/ziinaWebhook'
import type { Order, Product, Tenant } from '@/payload-types'
import { getTestPayload, unique } from './helpers'

let payload: Payload

const customer: CustomerInput = {
  customerName: 'Ayesha Khan',
  phone: '+971 50 123 4567',
  email: 'ayesha@example.com',
  address: 'Villa 1, Street 2',
  city: 'Dubai',
  country: 'United Arab Emirates',
}

// A stand-in for api-v2.ziina.com.
type Intent = { id: string; amount: number; currency_code: string; status: string; redirect_url: string }
let intents: Map<string, Intent>
let calls: { method: string; path: string; body?: Record<string, unknown>; auth: string | null }[]
let failCreate = false

const stubZiina = () => {
  intents = new Map()
  calls = []
  failCreate = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      const path = url.pathname.replace(/^\/api/, '')
      const method = init?.method ?? 'GET'
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined
      calls.push({ method, path, body, auth: new Headers(init?.headers).get('authorization') })
      const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status })

      if (path === '/webhook' && method === 'POST') return json({ success: true })
      if (path === '/payment_intent' && method === 'POST') {
        if (failCreate) return json({}, 500)
        const intent: Intent = {
          id: `pi_${intents.size + 1}`,
          amount: body!.amount as number,
          currency_code: body!.currency_code as string,
          status: 'requires_payment_instrument',
          redirect_url: `https://pay.ziina.test/pi_${intents.size + 1}`,
        }
        intents.set(intent.id, intent)
        return json(intent)
      }
      const match = path.match(/^\/payment_intent\/(.+)$/)
      if (match && method === 'GET') {
        const intent = intents.get(match[1])
        return intent ? json(intent) : json({}, 404)
      }
      return json({}, 404)
    }),
  )
}

const makeStore = async (overrides: Partial<Tenant> = {}) => {
  const tenant = (await payload.create({
    collection: 'tenants',
    data: {
      name: 'Ziina Test Store',
      slug: unique('ziina'),
      currency: 'AED',
      codEnabled: true,
      shippingFee: 20,
      codFee: 10,
      domains: [{ domain: `${unique('shop')}.example.com` }],
      ...overrides,
    },
  })) as Tenant
  return (await payload.update({
    collection: 'tenants',
    id: tenant.id,
    data: { ziinaApiKeyInput: 'ziina_key_abcd1234', ziinaEnabled: true, ziinaTestMode: true },
  })) as Tenant
}

// Reads a tenant the way server code does (Local API, access bypassed).
const reload = async (id: number) => (await payload.findByID({ collection: 'tenants', id, depth: 0 })) as Tenant
const reloadOrder = async (id: number) => (await payload.findByID({ collection: 'orders', id, depth: 0 })) as Order

const makeProduct = (tenant: Tenant, data: Partial<Product> = {}) =>
  payload.create({
    collection: 'products',
    data: { tenant: tenant.id, title: unique('Bag'), price: 100, status: 'published', stock: 5, ...data },
  }) as Promise<Product>

const stockOf = async (id: number) => ((await payload.findByID({ collection: 'products', id, depth: 0 })) as Product).stock

describe('secrets', () => {
  it('round-trips an encrypted value and never stores it in the clear', async () => {
    const stored = await encryptSecret('sk_live_secret')
    expect(stored).not.toContain('sk_live_secret')
    expect(await decryptSecret(stored)).toBe('sk_live_secret')
    expect(await encryptSecret('sk_live_secret')).not.toBe(stored)
  })

  it('verifies HMAC signatures and rejects anything else', async () => {
    const signature = await hmacSha256Hex('s3cret', '{"a":1}')
    expect(await verifyHmacSha256Hex('s3cret', '{"a":1}', signature)).toBe(true)
    expect(await verifyHmacSha256Hex('s3cret', '{"a":2}', signature)).toBe(false)
    expect(await verifyHmacSha256Hex('other', '{"a":1}', signature)).toBe(false)
    expect(await verifyHmacSha256Hex('s3cret', '{"a":1}', null)).toBe(false)
    expect(await verifyHmacSha256Hex('s3cret', '{"a":1}', 'not-hex')).toBe(false)
  })
})

describe('ziina', () => {
  beforeAll(async () => {
    payload = await getTestPayload()
  })
  beforeEach(stubZiina)
  afterEach(() => vi.unstubAllGlobals())

  describe('store settings', () => {
    it('lets store editors type the API key in the admin (virtual fields default to read only)', () => {
      const field = payload.collections.tenants.config.flattenedFields.find((candidate) => candidate.name === 'ziinaApiKeyInput')!
      expect(field.admin?.readOnly).toBe(false)
    })

    it('encrypts the key, registers a signed webhook for the store and keeps the key out of API reads', async () => {
      const store = await makeStore()
      const saved = await reload(store.id)

      expect(saved.ziinaApiKeyEncrypted).toMatch(/^v1:/)
      expect(saved.ziinaApiKeyEncrypted).not.toContain('abcd1234')
      expect(await decryptSecret(saved.ziinaApiKeyEncrypted!)).toBe('ziina_key_abcd1234')
      expect(saved.ziinaKeyHint).toBe('ends in 1234')

      const hook = calls.find((call) => call.path === '/webhook')!
      expect(hook.auth).toBe('Bearer ziina_key_abcd1234')
      expect(hook.body!.url).toBe(`https://${store.domains![0].domain}/next/ziina/webhook/${store.id}`)
      expect(await decryptSecret(saved.ziinaWebhookSecret!)).toBe(hook.body!.secret)

      // As a signed-in editor over the API, neither secret nor key comes back.
      const user = (await payload.find({ collection: 'users', limit: 1 })).docs[0]
      const viaApi = (await payload.findByID({ collection: 'tenants', id: store.id, user, overrideAccess: false })) as unknown as Record<string, unknown>
      expect(viaApi.ziinaApiKeyEncrypted).toBeUndefined()
      expect(viaApi.ziinaWebhookSecret).toBeUndefined()
      expect(viaApi.ziinaApiKeyInput).toBeUndefined()
      expect(viaApi.ziinaKeyHint).toBe('ends in 1234')
    })

    it('ignores credentials a client tries to write directly', async () => {
      const store = await makeStore()
      const before = await reload(store.id)
      const after = (await payload.update({
        collection: 'tenants',
        id: store.id,
        data: { name: 'Renamed', ziinaApiKeyEncrypted: 'v1:evil:evil', ziinaWebhookSecret: 'v1:evil:evil', ziinaKeyHint: 'ends in evil' },
      })) as Tenant
      const saved = await reload(store.id)
      expect(after.name).toBe('Renamed')
      expect(saved.ziinaApiKeyEncrypted).toBe(before.ziinaApiKeyEncrypted)
      expect(saved.ziinaWebhookSecret).toBe(before.ziinaWebhookSecret)
      expect(saved.ziinaKeyHint).toBe('ends in 1234')
    })

    it('refuses a key Ziina rejects and turning on without a key or outside AED', async () => {
      const plain = (await payload.create({
        collection: 'tenants',
        data: { name: 'Plain', slug: unique('plain'), currency: 'AED', domains: [{ domain: `${unique('plain')}.example.com` }] },
      })) as Tenant

      vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })))
      await expect(payload.update({ collection: 'tenants', id: plain.id, data: { ziinaApiKeyInput: 'bad_key' } })).rejects.toThrow()
      expect((await reload(plain.id)).ziinaApiKeyEncrypted).toBeFalsy()

      stubZiina()
      await expect(payload.update({ collection: 'tenants', id: plain.id, data: { ziinaEnabled: true } })).rejects.toThrow()

      const pkr = (await payload.create({
        collection: 'tenants',
        data: { name: 'Pkr', slug: unique('pkr'), currency: 'PKR', domains: [{ domain: `${unique('pkr')}.example.com` }] },
      })) as Tenant
      await payload.update({ collection: 'tenants', id: pkr.id, data: { ziinaApiKeyInput: 'key_pkr_1234' } })
      await expect(payload.update({ collection: 'tenants', id: pkr.id, data: { ziinaEnabled: true } })).rejects.toThrow()
    })
  })

  describe('orders', () => {
    it('holds stock, sends the amount in fils and waits for payment', async () => {
      const store = await makeStore({ freeShippingThreshold: null })
      const bag = await makeProduct(store, { price: 150 })

      const { order, redirectUrl } = await placeZiinaOrder({
        payload,
        tenant: await reload(store.id),
        lines: [{ productId: bag.id, quantity: 2 }],
        customer,
        siteUrl: 'https://shop.example.com',
      })

      expect(redirectUrl).toBe('https://pay.ziina.test/pi_1')
      // 2 x 150 + 20 shipping, and no cash on delivery fee on a card order.
      expect(order).toMatchObject({ paymentMethod: 'ziina', paymentStatus: 'awaiting_payment', status: 'pending', total: 320, codFee: 0 })
      expect(await stockOf(bag.id)).toBe(3)

      const request = calls.find((call) => call.path === '/payment_intent')!
      expect(request.body).toMatchObject({ amount: 32000, currency_code: 'AED', test: true })
      expect(String(request.body!.success_url)).toContain(`order=${order.orderNumber}&t=${order.accessToken}&result=success`)
      expect(String(request.body!.success_url).startsWith('https://shop.example.com/next/ziina/return')).toBe(true)
      expect((await reloadOrder(order.id)).ziinaPaymentIntentId).toBe('pi_1')
    })

    it('cancels the order and returns the stock when Ziina cannot start the payment', async () => {
      const store = await makeStore()
      const bag = await makeProduct(store)
      failCreate = true

      await expect(
        placeZiinaOrder({ payload, tenant: await reload(store.id), lines: [{ productId: bag.id, quantity: 1 }], customer, siteUrl: 'https://shop.example.com' }),
      ).rejects.toBeInstanceOf(OrderError)
      expect(await stockOf(bag.id)).toBe(5)
    })

    it('marks an order paid once, emails once, and refuses wrong amounts', async () => {
      const store = await makeStore({ notificationEmail: 'owner@example.com' })
      const tenant = await reload(store.id)
      const bag = await makeProduct(store, { price: 100 })
      const send = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)
      const { order } = await placeZiinaOrder({ payload, tenant, lines: [{ productId: bag.id, quantity: 1 }], customer, siteUrl: 'https://shop.example.com' })

      // Not paid yet: nothing changes.
      await settleZiinaOrder(payload, tenant, order)
      expect((await reloadOrder(order.id)).paymentStatus).toBe('awaiting_payment')
      expect(send).not.toHaveBeenCalled()

      // A completed intent for the wrong amount is never trusted.
      intents.get('pi_1')!.status = 'completed'
      intents.get('pi_1')!.amount = 1
      await settleZiinaOrder(payload, tenant, order)
      expect((await reloadOrder(order.id)).paymentStatus).toBe('awaiting_payment')

      intents.get('pi_1')!.amount = toMinorUnits(order.total)
      const settled = await settleZiinaOrder(payload, tenant, order, 'https://shop.example.com')
      expect(settled).toMatchObject({ paymentStatus: 'paid' })
      expect(settled.paidAt).toBeTruthy()
      // Customer and store each get one email.
      expect(send).toHaveBeenCalledTimes(2)

      // Return page and webhook racing: the second one changes nothing and sends nothing.
      expect(await markOrderPaid(payload, tenant, settled)).toBe(false)
      await settleZiinaOrder(payload, tenant, settled)
      expect(send).toHaveBeenCalledTimes(2)
      send.mockRestore()
    })

    it('cancels unpaid orders after the hold and gives the stock back, but spares ones that were paid', async () => {
      const store = await makeStore()
      const tenant = await reload(store.id)
      const bag = await makeProduct(store)
      const place = () => placeZiinaOrder({ payload, tenant, lines: [{ productId: bag.id, quantity: 1 }], customer, siteUrl: 'https://shop.example.com' })
      const age = (order: Order) =>
        payload.update({ collection: 'orders', id: order.id, data: { createdAt: new Date(Date.now() - 31 * 60_000).toISOString() }, overrideAccess: true })

      const abandoned = (await place()).order
      const paidLate = (await place()).order
      const fresh = (await place()).order
      expect(await stockOf(bag.id)).toBe(2)
      await age(abandoned)
      await age(paidLate)
      // Ziina says this one was paid, even though no webhook arrived.
      intents.get(paidLate.ziinaPaymentIntentId ?? 'pi_2')!.status = 'completed'
      const paidIntent = (await reloadOrder(paidLate.id)).ziinaPaymentIntentId!
      intents.get(paidIntent)!.status = 'completed'
      vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)

      await expireUnpaidOrders(payload, tenant)

      expect(await reloadOrder(abandoned.id)).toMatchObject({ status: 'cancelled', paymentStatus: 'failed' })
      expect(await reloadOrder(paidLate.id)).toMatchObject({ status: 'pending', paymentStatus: 'paid' })
      expect(await reloadOrder(fresh.id)).toMatchObject({ status: 'pending', paymentStatus: 'awaiting_payment' })
      // Only the abandoned order's unit came back.
      expect(await stockOf(bag.id)).toBe(3)
      vi.restoreAllMocks()
    })

    it('flags a payment that arrives after cancellation to the store, not the shopper', async () => {
      const store = await makeStore({ notificationEmail: 'owner@example.com' })
      const tenant = await reload(store.id)
      const bag = await makeProduct(store)
      const { order } = await placeZiinaOrder({ payload, tenant, lines: [{ productId: bag.id, quantity: 1 }], customer, siteUrl: 'https://shop.example.com' })
      await payload.update({ collection: 'orders', id: order.id, data: { status: 'cancelled', paymentStatus: 'failed' }, overrideAccess: true })
      const send = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)

      intents.get('pi_1')!.status = 'completed'
      const settled = await settleZiinaOrder(payload, tenant, await reloadOrder(order.id))

      expect(settled).toMatchObject({ status: 'cancelled', paymentStatus: 'paid' })
      expect(send).toHaveBeenCalledTimes(1)
      expect(send.mock.calls[0][0]).toMatchObject({ to: 'owner@example.com' })
      expect(String(send.mock.calls[0][0].subject)).toContain('after cancellation')
      send.mockRestore()
    })

    it('lets a shopper retry with a fresh payment, but not on a paid or cancelled order', async () => {
      const store = await makeStore()
      const tenant = await reload(store.id)
      const bag = await makeProduct(store)
      const { order } = await placeZiinaOrder({ payload, tenant, lines: [{ productId: bag.id, quantity: 1 }], customer, siteUrl: 'https://shop.example.com' })

      const url = await retryZiinaPayment({ payload, tenant, order: await reloadOrder(order.id), siteUrl: 'https://shop.example.com' })
      expect(url).toBe('https://pay.ziina.test/pi_2')
      expect((await reloadOrder(order.id)).ziinaPaymentIntentId).toBe('pi_2')

      await payload.update({ collection: 'orders', id: order.id, data: { status: 'cancelled' }, overrideAccess: true })
      await expect(retryZiinaPayment({ payload, tenant, order: await reloadOrder(order.id), siteUrl: 'https://shop.example.com' })).rejects.toBeInstanceOf(OrderError)
    })
  })

  describe('webhook', () => {
    const post = async (tenant: Tenant, body: string, sign = true) =>
      processZiinaWebhook({
        payload,
        tenantId: tenant.id,
        body,
        signature: sign ? await hmacSha256Hex((await decryptSecret(tenant.ziinaWebhookSecret!)), body) : 'f'.repeat(64),
      })

    it('rejects bad signatures and unknown stores, and settles on a signed event', async () => {
      const store = await makeStore()
      const tenant = await reload(store.id)
      const bag = await makeProduct(store)
      vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)
      const { order } = await placeZiinaOrder({ payload, tenant, lines: [{ productId: bag.id, quantity: 1 }], customer, siteUrl: 'https://shop.example.com' })
      const body = JSON.stringify({ event: 'payment_intent.status.updated', data: { id: 'pi_1', status: 'completed' } })

      expect(await post(tenant, body, false)).toBe(401)
      expect(await processZiinaWebhook({ payload, tenantId: 999999, body, signature: null })).toBe(404)
      expect((await reloadOrder(order.id)).paymentStatus).toBe('awaiting_payment')

      // The signed body claims "completed", but Ziina itself still says unpaid: believe Ziina.
      expect(await post(tenant, body)).toBe(200)
      expect((await reloadOrder(order.id)).paymentStatus).toBe('awaiting_payment')

      intents.get('pi_1')!.status = 'completed'
      expect(await post(tenant, body)).toBe(200)
      expect((await reloadOrder(order.id)).paymentStatus).toBe('paid')

      // Same event again, other events and unknown payments are all acknowledged without changes.
      expect(await post(tenant, body)).toBe(200)
      expect(await post(tenant, JSON.stringify({ event: 'refund.status.updated', data: { id: 'x' } }))).toBe(200)
      expect(await post(tenant, JSON.stringify({ event: 'payment_intent.status.updated', data: { id: 'unknown' } }))).toBe(200)
      expect(await post(tenant, 'not json')).toBe(400)
      vi.restoreAllMocks()
    })

    it("does not accept another store's signature", async () => {
      const one = await reload((await makeStore()).id)
      const two = await reload((await makeStore()).id)
      const body = JSON.stringify({ event: 'payment_intent.status.updated', data: { id: 'pi_1' } })
      const signedForTwo = await hmacSha256Hex(await decryptSecret(two.ziinaWebhookSecret!), body)
      expect(await processZiinaWebhook({ payload, tenantId: one.id, body, signature: signedForTwo })).toBe(401)
    })
  })
})
