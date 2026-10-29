import type { CollectionConfig } from 'payload'

import { isSuperAdmin } from '@/access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  hooks: {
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
