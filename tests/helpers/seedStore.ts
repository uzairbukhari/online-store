import { getPayload } from 'payload'
import config from '../../src/payload.config.js'
import type { Tenant } from '../../src/payload-types.js'

// The tests place orders and edit stock, so they only ever run against a database on this machine.
const assertLocalDatabase = () => {
  const { hostname } = new URL(process.env.DATABASE_URL ?? 'postgres://unset')
  if (!['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
    throw new Error(`End-to-end tests need a local DATABASE_URL, not ${hostname}`)
  }
}

export type TestStore = { id: number; slug: string; url: string; user: { email: string; password: string } }

// A store of its own with a store admin, one category and two products.
export async function seedStore(): Promise<TestStore> {
  assertLocalDatabase()
  const payload = await getPayload({ config })
  const slug = `e2e-${Date.now().toString(36)}`
  const user = { email: `${slug}@example.com`, password: 'local-test-password' }

  const store = (await payload.create({
    collection: 'tenants',
    data: { name: 'End to End Store', slug, currency: 'AED', codEnabled: true, shippingFee: 20 },
  })) as Tenant
  const tenant = store.id
  const category = await payload.create({ collection: 'categories', data: { tenant, title: 'Bags' } })
  await payload.create({
    collection: 'products',
    data: { tenant, title: 'Canvas Tote', price: 120, status: 'published', stock: 5, category: category.id, colors: [{ name: 'Sand' }, { name: 'Black' }] },
  })
  await payload.create({ collection: 'products', data: { tenant, title: 'Leather Belt', price: 80, status: 'published', stock: 2 } })
  await payload.create({ collection: 'users', data: { ...user, roles: ['store-admin'], tenants: [{ tenant }] } })
  return { id: tenant, slug, url: `http://${slug}.localhost:3000`, user }
}

export async function removeStore(store: TestStore): Promise<void> {
  assertLocalDatabase()
  const payload = await getPayload({ config })
  const where = { tenant: { equals: store.id } }
  for (const collection of ['orders', 'products', 'categories'] as const) await payload.delete({ collection, where })
  await payload.delete({ collection: 'users', where: { email: { equals: store.user.email } } })
  await payload.delete({ collection: 'tenants', id: store.id })
}
