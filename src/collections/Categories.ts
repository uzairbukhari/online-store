import type { CollectionConfig } from 'payload'

import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { autoSlug } from '@/hooks/slugify'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    group: 'Sell',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug'],
    description: 'Product categories within a store, e.g. "Maxi Dresses", "Sunglasses".',
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [assignSingleTenant, autoSlug('title')],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      index: true,
      admin: { description: 'URL part. Generated from the title when left empty.' },
    },
    { name: 'description', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
  ],
}
