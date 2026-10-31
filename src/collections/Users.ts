import { Forbidden, type CollectionConfig } from 'payload'

import { isSuperAdmin } from '@/access/roles'
import { isCloudflareWorker } from '@/lib/runtime'

const PASSWORD_OPERATIONS = new Set(['create', 'login', 'forgotPassword', 'resetPassword', 'update'])

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    group: 'Team',
    useAsTitle: 'email',
    defaultColumns: ['email', 'roles', 'tenants', 'updatedAt'],
  },
  auth: true,
  hooks: {
    beforeOperation: [
      // Password hashing cannot run on Cloudflare Workers, so accounts are created and used only
      // from the admin panel on your own machine. This also stops anyone signing up on the live site.
      ({ operation }) => {
        if (isCloudflareWorker && PASSWORD_OPERATIONS.has(operation)) {
          throw new Forbidden()
        }
      },
    ],
    beforeChange: [
      // The very first account becomes the super admin.
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) data.roles = ['super-admin']
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['store-admin'],
      options: [
        { label: 'Super admin (all stores)', value: 'super-admin' },
        { label: 'Store admin', value: 'store-admin' },
      ],
      access: {
        create: isSuperAdmin,
        update: isSuperAdmin,
      },
      saveToJWT: true,
    },
  ],
}
