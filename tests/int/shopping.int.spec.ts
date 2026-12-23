import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { MAX_QTY, maxQuantity, reconcileCart, type CartItem } from '@/lib/cart'
import { checkField, checkForm } from '@/lib/checkoutForm'
import { countFilters, parseShopParams } from '@/lib/shopQuery'
import { getCatalogFacts, getCategories, getProducts, getShopFacets, matchOptions } from '@/lib/store'
import { contrast, readableAccent } from '@/lib/theme'
import type { Product, Tenant } from '@/payload-types'
import { getTestPayload, unique } from './helpers'

const line = (data: Partial<CartItem> = {}): CartItem => ({ productId: 1, slug: 'dress', title: 'Dress', price: 100, quantity: 1, ...data })
const product = (data = {}) => ({ id: 1, slug: 'dress', title: 'Dress', price: 100, stock: null, sizes: [], colors: [], image: null, ...data })

describe('cart', () => {
  it('shares stock between the sizes of one product', () => {
    const small = line({ size: 'S', quantity: 2, stock: 5 })
    const medium = line({ size: 'M', quantity: 1, stock: 5 })
    expect(maxQuantity([small, medium], medium)).toBe(3)
    expect(maxQuantity([small], line({ stock: null }))).toBe(MAX_QTY)
  })

  it('leaves an up-to-date cart alone', () => {
    const { items, notices } = reconcileCart([line()], [product()])
    expect(items[0]).toMatchObject({ price: 100, quantity: 1 })
    expect(notices).toEqual([])
  })

  it('takes new prices, trims to stock and says so', () => {
    const { items, notices } = reconcileCart(
      [line({ size: 'S', quantity: 2 }), line({ size: 'M', quantity: 3 })],
      [product({ price: 90, stock: 4, sizes: ['S', 'M'] })],
    )
    expect(items.map((item) => item.quantity)).toEqual([2, 2])
    expect(items.every((item) => item.price === 90)).toBe(true)
    expect(notices).toContain('Only 4 of Dress left, so we updated the quantity')
    expect(notices).toContain('The price of Dress has changed')
  })

  it('marks sold out, removed and discontinued options as unavailable, once', () => {
    const gone = reconcileCart([line()], [])
    expect(gone.items[0].unavailable).toBe(true)
    expect(reconcileCart(gone.items, []).notices).toEqual([])
    expect(reconcileCart([line()], [product({ stock: 0 })]).items[0].unavailable).toBe(true)
    expect(reconcileCart([line({ size: 'XL' })], [product({ sizes: ['S'] })]).items[0].unavailable).toBe(true)
  })
})

describe('checkout form', () => {
  it('explains what is wrong beside the field', () => {
    expect(checkField('phone', '+971 50 123 4567')).toBeNull()
    expect(checkField('phone', 'call me')).toMatch(/phone number/)
    expect(checkField('email', '')).toBeNull()
    expect(checkField('email', 'nope')).toMatch(/email/)
  })

  it('lists only the fields with a problem', () => {
    const errors = checkForm({ customerName: 'Ayesha', phone: '', email: '', address: 'House 1', city: ' ', country: 'Pakistan', notes: '' })
    expect(Object.keys(errors).sort()).toEqual(['city', 'phone'])
  })
})

describe('shop address', () => {
  it('reads filters and ignores nonsense', () => {
    const query = parseShopParams({ q: '  silk ', size: ['S', 'M'], color: 'Red', min: '10', max: 'abc', sale: '1', stock: 'in', sort: 'constructor', page: '-4' })
    expect(query).toMatchObject({ search: 'silk', page: 1, filters: { sizes: ['S', 'M'], colors: ['Red'], minPrice: 10, maxPrice: undefined, onSale: true, inStock: true } })
    expect(countFilters(query.filters)).toBe(6)
  })

  it('only accepts known sort orders', () => {
    expect(parseShopParams({ sort: 'price-asc' }).sort).toBe('price-asc')
    expect(parseShopParams({ sort: 'toString' }).sort).toBe('new')
    expect(parseShopParams({ sort: 'createdBy' }).sort).toBe('new')
  })
})

describe('readableAccent', () => {
  it('keeps a readable accent and darkens a faint one', () => {
    expect(readableAccent('#b4295e', '#ffffff', '#111111')).toBe('#b4295e')
    expect(contrast(readableAccent('#ffd6e8', '#ffffff', '#111111'), '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('product search and filters', () => {
  let payload: Payload
  let store: Tenant
  let other: Tenant

  const add = (tenant: Tenant, data: Partial<Product>) =>
    payload.create({ collection: 'products', data: { tenant: tenant.id, title: unique('Product'), price: 100, status: 'published', ...data } })
  const titles = async (query: Omit<Parameters<typeof getProducts>[0], 'tenantId'>) =>
    (await getProducts({ tenantId: store.id, ...query })).docs.map((item) => item.title).sort()

  beforeAll(async () => {
    payload = await getTestPayload()
    const createStore = () => payload.create({ collection: 'tenants', data: { name: 'Shop', slug: unique('shop'), currency: 'AED' } }) as Promise<Tenant>
    store = await createStore()
    other = await createStore()
    await add(store, { title: 'Silk dress', price: 300, compareAtPrice: 400, sizes: [{ value: 'S' }], colors: [{ name: 'Red' }] })
    await add(store, { title: 'Linen dress', price: 150, stock: 0, sizes: [{ value: 'M' }], colors: [{ name: 'Blue' }] })
    await add(store, { title: 'Silk scarf', price: 50, stock: 4 })
    await add(store, { title: 'Silk draft', status: 'draft' })
    await add(other, { title: 'Silk from another store', sizes: [{ value: 'XXL' }] })
  })

  it('never shows drafts or another store', async () => {
    expect(await titles({ search: 'silk' })).toEqual(['Silk dress', 'Silk scarf'])
    const facets = await getShopFacets(store.id, {})
    expect(facets.sizes.map(({ name }) => name).sort()).toEqual(['M', 'S'])
    expect(facets).toMatchObject({ minPrice: 50, maxPrice: 300, hasSale: true })
  })

  it('treats different spellings of a size as one choice', async () => {
    const shop = (await payload.create({ collection: 'tenants', data: { name: 'Shop', slug: unique('shop'), currency: 'AED' } })) as Tenant
    for (const value of ['Medium', 'medium', 'Medium ']) await add(shop, { sizes: [{ value }] })
    const { sizes } = await getShopFacets(shop.id, {})
    expect(sizes.map(({ name }) => name.toLowerCase())).toEqual(['medium'])
    const { totalDocs } = await getProducts({ tenantId: shop.id, filters: { sizes: matchOptions(['Medium'], sizes) } })
    expect(totalDocs).toBe(3)
  })

  it('combines filters', async () => {
    expect(await titles({ filters: { onSale: true } })).toEqual(['Silk dress'])
    expect(await titles({ filters: { inStock: true } })).toEqual(['Silk dress', 'Silk scarf'])
    expect(await titles({ filters: { sizes: ['S', 'M'], colors: ['Blue'] } })).toEqual(['Linen dress'])
    expect(await titles({ filters: { minPrice: 100, maxPrice: 200 } })).toEqual(['Linen dress'])
    expect(await titles({ search: 'silk', filters: { sizes: ['M'] } })).toEqual([])
  })
})

describe('catalog facts', () => {
  it('counts only the published pieces of one store', async () => {
    const payload = await getTestPayload()
    const make = async (name: string) =>
      (await payload.create({ collection: 'tenants', data: { name, slug: unique('facts'), currency: 'AED' } })) as Tenant
    const [store, other] = [await make('Facts'), await make('Other')]
    const category = await payload.create({ collection: 'categories', data: { title: 'Party', tenant: store.id } })
    const add = (tenant: Tenant, data: object) =>
      payload.create({ collection: 'products', data: { title: 'Suit', status: 'published', tenant: tenant.id, ...data } as never })
    await add(store, { title: 'Maxi', price: 80, compareAtPrice: 100, category: category.id })
    await add(store, { title: 'Suit', price: 50, category: category.id })
    await add(store, { title: 'Loose', price: 30 })
    await add(store, { title: 'Hidden', price: 5, status: 'draft', category: category.id })
    await add(other, { title: 'Elsewhere', price: 1 })

    const facts = await getCatalogFacts(store.id)
    expect(facts.count).toBe(3)
    expect(facts.from).toBe(30)
    expect(facts.byCategory.size).toBe(1)
    expect(facts.byCategory.get(category.id)).toMatchObject({ count: 2, from: 50, off: 20 })
  })
})

// Browsers drop a space at the end of a link, which used to open "Shop all" instead of the collection.
describe('category addresses with stray spaces', () => {
  it('are linked and looked up without them', async () => {
    const payload = await getTestPayload()
    const store = (await payload.create({ collection: 'tenants', data: { name: 'Spaces', slug: unique('spaces'), currency: 'AED' } })) as Tenant
    await payload.create({ collection: 'categories', data: { title: 'Lawn', slug: 'Lawn Collection ', tenant: store.id } })
    expect((await getCategories(store.id))[0].slug).toBe('Lawn Collection')
    expect(parseShopParams({ category: 'Lawn Collection ' }).category).toBe('Lawn Collection')
  })
})
