import { sql } from '@payloadcms/db-postgres/drizzle'
import crypto from 'crypto'
import type { Payload, PayloadRequest } from 'payload'

import type { Media, Order, Product, Tenant } from '@/payload-types'
import { formatMoney, roundMoney } from './money'
import { orderEmailHtml, orderEmailText } from './orderEmail'
import { ziinaKeyFor, ziinaReady } from './payments'
import { createPaymentIntent, getPaymentIntent, toMinorUnits, ZIINA_MIN_AMOUNT, ZiinaError } from './ziina'

export type CartLineInput = {
  productId: number
  quantity: number
  size?: string | null
  color?: string | null
}

export type CustomerInput = {
  customerName: string
  phone: string
  email?: string | null
  address: string
  city: string
  country: string
  notes?: string | null
}

export class OrderError extends Error {}

const MAX_QTY_PER_LINE = 20

const required = (value: unknown, label: string): string => {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) throw new OrderError(`${label} is required`)
  if (text.length > 500) throw new OrderError(`${label} is too long`)
  return text
}

const optional = (value: unknown): string | undefined => {
  const text = typeof value === 'string' ? value.trim().slice(0, 1000) : ''
  return text || undefined
}

export const validateCustomer = (input: CustomerInput): CustomerInput => {
  const phone = required(input.phone, 'Phone')
  if (!/^[+\d][\d\s-]{6,19}$/.test(phone)) throw new OrderError('Phone number looks invalid')
  const email = optional(input.email)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new OrderError('Email looks invalid')

  return {
    customerName: required(input.customerName, 'Name'),
    phone,
    email,
    address: required(input.address, 'Address'),
    city: required(input.city, 'City'),
    country: required(input.country, 'Country'),
    notes: optional(input.notes),
  }
}

export const computeFees = (tenant: Tenant, subtotal: number, method: 'cod' | 'ziina' = 'cod') => {
  const threshold = tenant.freeShippingThreshold
  const shippingFee =
    typeof threshold === 'number' && threshold > 0 && subtotal >= threshold ? 0 : (tenant.shippingFee ?? 0)
  // The cash on delivery fee only applies to cash on delivery.
  const codFee = method === 'cod' ? (tenant.codFee ?? 0) : 0
  return { shippingFee, codFee, total: roundMoney(subtotal + shippingFee + codFee) }
}

const newOrderNumber = () =>
  `${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`

export type PaymentMethod = 'cod' | 'ziina'

// Validates the cart against the database, takes stock and writes the order.
// Prices, stock and store ownership come from the database; the client only sends IDs and quantities.
const createOrder = async ({
  payload,
  tenant,
  lines,
  customer,
  method,
}: {
  payload: Payload
  tenant: Tenant
  lines: CartLineInput[]
  customer: CustomerInput
  method: PaymentMethod
}): Promise<{ order: Order; products: Map<number, Product> }> => {
  if (!Array.isArray(lines) || lines.length === 0) throw new OrderError('Your cart is empty')
  if (lines.length > 50) throw new OrderError('Too many items in cart')

  const details = validateCustomer(customer)

  const ids = [...new Set(lines.map((line) => Number(line.productId)))]
  const { docs } = await payload.find({
    collection: 'products',
    where: {
      and: [{ id: { in: ids } }, { tenant: { equals: tenant.id } }, { status: { equals: 'published' } }],
    },
    limit: ids.length,
    depth: 0,
  })
  const products = new Map((docs as Product[]).map((product) => [product.id, product]))

  const requestedQty = new Map<number, number>()
  const items = lines.map((line) => {
    const product = products.get(Number(line.productId))
    if (!product) throw new OrderError('A product in your cart is no longer available')

    const quantity = Math.floor(Number(line.quantity))
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
      throw new OrderError(`Invalid quantity for ${product.title}`)
    }

    const sizes = (product.sizes ?? []).map((size) => size.value)
    const size = line.size ?? undefined
    if (sizes.length && (!size || !sizes.includes(size))) {
      throw new OrderError(`Choose a size for ${product.title}`)
    }
    const colors = (product.colors ?? []).map((color) => color.name)
    const color = line.color ?? undefined
    if (colors.length && (!color || !colors.includes(color))) {
      throw new OrderError(`Choose a color for ${product.title}`)
    }

    requestedQty.set(product.id, (requestedQty.get(product.id) ?? 0) + quantity)

    return {
      product: product.id,
      title: product.title,
      size: sizes.length ? size : undefined,
      color: colors.length ? color : undefined,
      unitPrice: product.price,
      quantity,
      lineTotal: roundMoney(product.price * quantity),
    }
  })

  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0))
  const { shippingFee, codFee, total } = computeFees(tenant, subtotal, method)

  if (method === 'ziina' && toMinorUnits(total) < ZIINA_MIN_AMOUNT * 100) {
    throw new OrderError(`Card payments start at ${ZIINA_MIN_AMOUNT} ${tenant.currency}`)
  }

  const reserved = await reserveStock(payload, products, requestedQty)

  try {
    const order = (await payload.create({
      collection: 'orders',
      overrideAccess: true,
      data: {
        tenant: tenant.id,
        orderNumber: newOrderNumber(),
        accessToken: crypto.randomBytes(16).toString('hex'),
        status: 'pending',
        paymentMethod: method,
        paymentStatus: method === 'ziina' ? 'awaiting_payment' : 'not_required',
        ...details,
        items,
        subtotal,
        shippingFee,
        codFee,
        total,
        currency: tenant.currency,
      },
    })) as Order
    return { order, products }
  } catch (error) {
    await releaseStock(payload, reserved)
    throw error
  }
}

// Builds a cash-on-delivery order from cart lines.
export const placeCodOrder = async ({
  payload,
  tenant,
  lines,
  customer,
  siteUrl,
}: {
  payload: Payload
  tenant: Tenant
  lines: CartLineInput[]
  customer: CustomerInput
  // Public origin of the store, used for links and images in emails.
  siteUrl?: string
}): Promise<Order> => {
  if (!tenant.codEnabled) throw new OrderError('Cash on delivery is not available for this store')
  const { order, products } = await createOrder({ payload, tenant, lines, customer, method: 'cod' })

  await sendOrderEmails(payload, tenant, order, products, siteUrl).catch((error) =>
    payload.logger.error({ err: error, msg: `Order email failed for ${order.orderNumber}` }),
  )

  return order
}

// Unpaid card orders hold their stock this long before they are cancelled.
export const ZIINA_HOLD_MINUTES = 30

const ziinaUrls = (order: Order, siteUrl: string) => {
  const base = `${siteUrl}/next/ziina/return?order=${encodeURIComponent(order.orderNumber)}&t=${order.accessToken}`
  return { successUrl: `${base}&result=success`, cancelUrl: `${base}&result=cancel`, failureUrl: `${base}&result=failure` }
}

// Starts a Ziina payment for an order and returns where to send the shopper.
const startZiinaPayment = async (payload: Payload, tenant: Tenant, order: Order, siteUrl: string): Promise<string> => {
  const apiKey = await ziinaKeyFor(tenant)
  if (!apiKey) throw new OrderError('Card payments are not available for this store')
  try {
    const intent = await createPaymentIntent(apiKey, {
      amount: toMinorUnits(order.total),
      currency: order.currency,
      message: `${tenant.name} order ${order.orderNumber}`,
      ...ziinaUrls(order, siteUrl),
      test: tenant.ziinaTestMode !== false,
      expiry: Date.now() + ZIINA_HOLD_MINUTES * 60_000,
    })
    if (!intent.redirect_url) throw new ZiinaError('Ziina did not return a payment page')
    await payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: true,
      data: { ziinaPaymentIntentId: intent.id, paymentStatus: 'awaiting_payment' },
    })
    return intent.redirect_url
  } catch (error) {
    payload.logger.error({ err: error, msg: `Ziina payment could not start for ${order.orderNumber}` })
    throw new OrderError('Card payment is unavailable right now. Please try again or pay on delivery.')
  }
}

// Builds an order that waits for a Ziina payment. Stock is held until it is paid or expires.
export const placeZiinaOrder = async ({
  payload,
  tenant,
  lines,
  customer,
  siteUrl,
}: {
  payload: Payload
  tenant: Tenant
  lines: CartLineInput[]
  customer: CustomerInput
  // Public origin of the store; Ziina sends the shopper back here.
  siteUrl: string
}): Promise<{ order: Order; redirectUrl: string }> => {
  if (!ziinaReady(tenant)) throw new OrderError('Card payments are not available for this store')

  // Give back stock held by abandoned card orders before taking more.
  await expireUnpaidOrders(payload, tenant).catch((error) => payload.logger.error({ err: error, msg: 'Expiring unpaid orders failed' }))

  const { order } = await createOrder({ payload, tenant, lines, customer, method: 'ziina' })
  try {
    const redirectUrl = await startZiinaPayment(payload, tenant, order, siteUrl)
    // Reloaded so the caller sees the payment intent that was just attached.
    return { order: (await payload.findByID({ collection: 'orders', id: order.id, depth: 0, overrideAccess: true })) as Order, redirectUrl }
  } catch (error) {
    // No payment page, so nothing to wait for: cancel (which puts the stock back).
    await payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: true,
      data: { status: 'cancelled', paymentStatus: 'failed' },
    })
    throw error
  }
}

// New payment attempt for an order that is still open (for example after a declined card).
export const retryZiinaPayment = async ({
  payload,
  tenant,
  order,
  siteUrl,
}: {
  payload: Payload
  tenant: Tenant
  order: Order
  siteUrl: string
}): Promise<string> => {
  if (order.paymentMethod !== 'ziina' || order.status === 'cancelled' || order.paymentStatus === 'paid') {
    throw new OrderError('This order cannot be paid any more')
  }
  return startZiinaPayment(payload, tenant, order, siteUrl)
}

const itemProducts = async (payload: Payload, order: Order) => {
  const ids = (order.items ?? []).flatMap((item) => {
    const id = typeof item.product === 'object' ? item.product?.id : item.product
    return id ? [id] : []
  })
  if (!ids.length) return new Map<number, Product>()
  const { docs } = await payload.find({ collection: 'products', where: { id: { in: ids } }, limit: ids.length, depth: 0 })
  return new Map((docs as Product[]).map((product) => [product.id, product]))
}

// Marks a card order paid. Safe to call from both the return page and the webhook:
// only the call that flips the status sends the emails.
export const markOrderPaid = async (payload: Payload, tenant: Tenant, order: Order, siteUrl?: string): Promise<boolean> => {
  const result = (await payload.db.drizzle.execute(
    sql`UPDATE orders SET payment_status = 'paid', paid_at = now() WHERE id = ${order.id} AND payment_status <> 'paid' RETURNING id`,
  )) as { rows?: unknown[] }
  if (!(result.rows ?? []).length) return false

  const paid = (await payload.findByID({ collection: 'orders', id: order.id, depth: 0, overrideAccess: true })) as Order
  const wasCancelled = paid.status === 'cancelled'
  const products = await itemProducts(payload, paid)
  // A payment can land after the hold expired. The shopper is not told "confirmed";
  // the store is, so it can ship (stock permitting) or refund in Ziina.
  await sendOrderEmails(payload, tenant, paid, products, siteUrl, { latePayment: wasCancelled }).catch((error) =>
    payload.logger.error({ err: error, msg: `Order email failed for ${paid.orderNumber}` }),
  )
  return true
}

// Asks Ziina what happened to the order's payment and updates the order to match.
// The browser return URL and webhook body are never trusted on their own.
export const settleZiinaOrder = async (payload: Payload, tenant: Tenant, order: Order, siteUrl?: string): Promise<Order> => {
  if (order.paymentMethod !== 'ziina' || !order.ziinaPaymentIntentId || order.paymentStatus === 'paid') return order
  const apiKey = await ziinaKeyFor(tenant)
  if (!apiKey) return order

  const intent = await getPaymentIntent(apiKey, order.ziinaPaymentIntentId)
  if (intent.id !== order.ziinaPaymentIntentId) return order

  if (intent.status === 'completed') {
    if (intent.amount !== toMinorUnits(order.total) || intent.currency_code.toUpperCase() !== order.currency.toUpperCase()) {
      payload.logger.error({ msg: `Ziina amount mismatch for order ${order.orderNumber}; not marking paid` })
      return order
    }
    await markOrderPaid(payload, tenant, order, siteUrl)
  } else if ((intent.status === 'failed' || intent.status === 'canceled') && order.paymentStatus === 'awaiting_payment') {
    await payload.update({ collection: 'orders', id: order.id, overrideAccess: true, data: { paymentStatus: 'failed' } })
  }
  return (await payload.findByID({ collection: 'orders', id: order.id, depth: 0, overrideAccess: true })) as Order
}

// Cancels card orders that were never paid, which puts their stock back on the shelf.
// Checks Ziina first so a payment whose webhook was late is never cancelled.
export const expireUnpaidOrders = async (payload: Payload, tenant: Tenant, limit = 20) => {
  const cutoff = new Date(Date.now() - ZIINA_HOLD_MINUTES * 60_000).toISOString()
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [
        { tenant: { equals: tenant.id } },
        { paymentMethod: { equals: 'ziina' } },
        { paymentStatus: { in: ['awaiting_payment', 'failed'] } },
        { status: { equals: 'pending' } },
        { createdAt: { less_than: cutoff } },
      ],
    },
    limit,
    depth: 0,
    overrideAccess: true,
  })
  for (const order of docs as Order[]) {
    const settled = await settleZiinaOrder(payload, tenant, order).catch(() => order)
    if (settled.paymentStatus === 'paid') continue
    await payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: true,
      data: { status: 'cancelled', paymentStatus: 'failed' },
    })
  }
  return docs.length
}

// Inside a hook, stock moves with the surrounding write: same transaction, same rollback.
const dbFor = async (payload: Payload, req?: PayloadRequest) => {
  const transactionID = req?.transactionID ? await req.transactionID : null
  const session = transactionID ? (payload.db.sessions?.[transactionID]?.db as typeof payload.db.drizzle | undefined) : undefined
  return session || payload.db.drizzle
}

const stockChange = async (payload: Payload, id: number, delta: number, req?: PayloadRequest) => {
  const db = await dbFor(payload, req)
  // Single conditional UPDATE: concurrent orders cannot both take the last unit.
  const result = (await db.execute(
    sql`UPDATE products SET stock = stock + ${delta} WHERE id = ${id} AND stock IS NOT NULL AND stock + ${delta} >= 0 RETURNING stock`,
  )) as { rows?: unknown[] }
  return (result.rows ?? []).length > 0
}

// Takes stock for every tracked product, or none of it. Untracked (empty) stock is unlimited.
const reserveStock = async (
  payload: Payload,
  products: Map<number, Product>,
  quantities: Map<number, number>,
  req?: PayloadRequest,
) => {
  const reserved: [number, number][] = []
  for (const [id, qty] of quantities) {
    const product = products.get(id)!
    if (typeof product.stock !== 'number') continue
    if (!(await stockChange(payload, id, -qty, req))) {
      await releaseStock(payload, reserved, req)
      const { stock } = await payload.findByID({ collection: 'products', id, depth: 0, req })
      throw new OrderError(stock ? `Only ${stock} of ${product.title} left` : `${product.title} is sold out`)
    }
    reserved.push([id, qty])
  }
  return reserved
}

const releaseStock = async (payload: Payload, reserved: [number, number][], req?: PayloadRequest) => {
  for (const [id, qty] of reserved) await stockChange(payload, id, qty, req)
}

const quantitiesOf = (items: Order['items']) => {
  const quantities = new Map<number, number>()
  for (const item of items ?? []) {
    const id = typeof item.product === 'object' ? item.product?.id : item.product
    if (id) quantities.set(id, (quantities.get(id) ?? 0) + item.quantity)
  }
  return quantities
}

// Cancelling an order puts its units back on the shelf.
export const restockOrderItems = async (req: PayloadRequest, items: Order['items']) => {
  await releaseStock(req.payload, [...quantitiesOf(items)], req)
}

// Reopening a cancelled order takes the units again, all or nothing.
export const reserveOrderItems = async (req: PayloadRequest, items: Order['items']) => {
  const quantities = quantitiesOf(items)
  if (!quantities.size) return
  const { docs } = await req.payload.find({
    collection: 'products',
    where: { id: { in: [...quantities.keys()] } },
    limit: quantities.size,
    depth: 0,
    req,
  })
  const products = new Map((docs as Product[]).map((product) => [product.id, product]))
  // Deleted products have nothing to take back.
  for (const id of quantities.keys()) if (!products.has(id)) quantities.delete(id)
  await reserveStock(req.payload, products, quantities, req)
}

const orderSummaryText = (tenant: Tenant, order: Order, note?: string) => {
  const money = (amount: number) => formatMoney(amount, order.currency, tenant.locale ?? undefined)
  const lines = (order.items ?? []).map((item) => {
    const variant = [item.size, item.color].filter(Boolean).join(' / ')
    return `- ${item.title}${variant ? ` (${variant})` : ''} x${item.quantity}: ${money(item.lineTotal)}`
  })
  return [
    ...(note ? [note, ''] : []),
    `Order ${order.orderNumber}`,
    ...lines,
    `Subtotal: ${money(order.subtotal)}`,
    `Shipping: ${money(order.shippingFee)}`,
    ...(order.codFee ? [`Cash on delivery fee: ${money(order.codFee)}`] : []),
    order.paymentMethod === 'ziina' ? `Total (paid by card): ${money(order.total)}` : `Total (pay on delivery): ${money(order.total)}`,
    '',
    `Deliver to: ${order.customerName}, ${order.address}, ${order.city}, ${order.country}`,
    `Phone: ${order.phone}`,
  ].join('\n')
}

// Main photo of each ordered product, for the customer email thumbnails.
const productPhotos = async (payload: Payload, products: Map<number, Product>) => {
  const firstImage = new Map<number, number>()
  for (const product of products.values()) {
    const image = product.images?.[0]
    const id = typeof image === 'object' ? image?.id : image
    if (id) firstImage.set(product.id, id)
  }
  if (!firstImage.size) return new Map<number, Media>()
  const { docs } = await payload.find({
    collection: 'media',
    where: { id: { in: [...new Set(firstImage.values())] } },
    limit: firstImage.size,
    depth: 0,
  })
  const media = new Map((docs as Media[]).map((doc) => [doc.id, doc]))
  return new Map([...firstImage].flatMap(([productId, mediaId]) => (media.has(mediaId) ? [[productId, media.get(mediaId)!]] : [])))
}

const sendOrderEmails = async (
  payload: Payload,
  tenant: Tenant,
  order: Order,
  products: Map<number, Product>,
  siteUrl?: string,
  options: { latePayment?: boolean } = {},
) => {
  const sends: Promise<unknown>[] = []
  // Mail goes out under the store's own name; replies reach the store owner.
  const fromAddress = process.env.EMAIL_FROM
  const from = fromAddress ? { name: tenant.name, address: fromAddress } : undefined

  if (order.email && !options.latePayment) {
    const photos = await productPhotos(payload, products).catch(() => undefined)
    const input = { tenant, order, siteUrl, photos }
    sends.push(
      payload.sendEmail({
        from,
        to: order.email,
        replyTo: tenant.notificationEmail ?? undefined,
        subject: `Your ${tenant.name} order ${order.orderNumber} is confirmed`,
        text: orderEmailText(input),
        html: orderEmailHtml(input),
      }),
    )
  }
  if (tenant.notificationEmail) {
    sends.push(
      payload.sendEmail({
        from,
        to: tenant.notificationEmail,
        replyTo: order.email ?? undefined,
        subject: options.latePayment
          ? `Payment arrived after cancellation: order ${order.orderNumber} - ${formatMoney(order.total, order.currency)}`
          : `New ${order.paymentMethod === 'ziina' ? 'paid card' : 'COD'} order ${order.orderNumber} - ${formatMoney(order.total, order.currency)}`,
        text: orderSummaryText(
          tenant,
          order,
          options.latePayment
            ? 'This order was cancelled because payment did not arrive in time, but the customer has now paid. Reopen it to ship, or refund the payment in Ziina.'
            : undefined,
        ),
      }),
    )
  }

  await Promise.all(sends)
}
