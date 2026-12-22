import type { Payload, Where } from 'payload'

import type { Tenant, User } from '@/payload-types'

export type SetupStep = { label: string; hint: string; href: string; done: boolean }

const ADMIN = '/admin'

// What a store still needs before it can sell, worked out from what is really there.
export const setupSteps = async (payload: Payload, user: User, store: Tenant): Promise<SetupStep[]> => {
  const own = (where: Where = {}): Where => ({ and: [{ tenant: { equals: store.id } }, where] })
  const count = (collection: 'products' | 'categories' | 'pages', where?: Where) =>
    payload.count({ collection, where: own(where), user, overrideAccess: false }).then((result) => result.totalDocs)
  const [categories, live, home] = await Promise.all([
    count('categories'),
    count('products', { status: { equals: 'published' } }),
    count('pages', { and: [{ slug: { equals: 'home' } }, { _status: { equals: 'published' } }] }),
  ])
  const settings = `${ADMIN}/collections/tenants/${store.id}`
  return [
    { label: 'Add your logo', hint: 'Shown in the header, on order emails and packing slips.', href: settings, done: Boolean(store.logo) },
    { label: 'Create a category', hint: 'Categories become the store menu.', href: `${ADMIN}/collections/categories/create`, done: categories > 0 },
    { label: 'Publish your first product', hint: 'Add a photo and a price, or let AI write the details.', href: `${ADMIN}/collections/products/create`, done: live > 0 },
    { label: 'Publish the home page', hint: 'Choose the hero and the sections shoppers see first.', href: `${ADMIN}/collections/pages`, done: home > 0 },
    {
      label: 'Turn on a payment method',
      hint: 'Cash on delivery, card payments with Ziina, or both.',
      href: settings,
      done: Boolean(store.codEnabled || store.ziinaEnabled),
    },
    { label: 'Get order alerts', hint: 'Add the email address that new orders are sent to.', href: settings, done: Boolean(store.notificationEmail) },
  ]
}
