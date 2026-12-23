import { commitTransaction, initTransaction, killTransaction, type Endpoint } from 'payload'

import { isSuperAdminUser } from '@/access/roles'
import { newStoreData, parseNewStore } from '@/lib/newStore'

// POST /api/tenants/set-up: a store with its look, categories and a published home page in one step.
// All of it is saved or none of it, so a failure never leaves half a store behind.
export const createStoreEndpoint: Endpoint = {
  path: '/set-up',
  method: 'post',
  handler: async (req) => {
    if (!isSuperAdminUser(req.user)) return Response.json({ errors: [{ message: 'Only super admins can create stores' }] }, { status: 403 })
    const body = await req.json?.().catch(() => null)
    const { input, errors } = parseNewStore(body && typeof body === 'object' ? body : {})
    if (Object.keys(errors).length) return Response.json({ fields: errors, errors: [{ message: 'Check the highlighted fields' }] }, { status: 400 })

    const access = { req, user: req.user, overrideAccess: false } as const
    const taken = await req.payload.count({ ...access, collection: 'tenants', where: { slug: { equals: input.slug } } })
    if (taken.totalDocs) {
      const message = 'Another store already uses this address'
      return Response.json({ fields: { slug: message }, errors: [{ message }] }, { status: 409 })
    }

    const data = newStoreData(input)
    const transaction = await initTransaction(req)
    try {
      const tenant = await req.payload.create({ ...access, collection: 'tenants', data: data.tenant })
      for (const title of input.categories) {
        await req.payload.create({ ...access, collection: 'categories', data: { title, tenant: tenant.id } })
      }
      const home = await req.payload.create({
        ...access,
        collection: 'pages',
        data: { tenant: tenant.id, title: 'Home', slug: 'home', layout: data.homeLayout, _status: 'published' },
      })
      if (transaction) await commitTransaction(req)
      return Response.json({ id: tenant.id, slug: tenant.slug, name: tenant.name, homePage: home.id })
    } catch (error) {
      if (transaction) await killTransaction(req)
      req.payload.logger.error({ err: error, msg: 'Could not create the store' })
      return Response.json({ errors: [{ message: 'The store could not be created. Nothing was saved, so you can try again.' }] }, { status: 500 })
    }
  },
}
