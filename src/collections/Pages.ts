import type { CollectionConfig } from 'payload'

import { pageBlocks } from '@/blocks'
import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { autoSlug } from '@/hooks/slugify'

// Page layouts are a stack of blocks per store. The page with slug "home" is the home page.
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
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
      admin: { position: 'sidebar', description: '"home" is the store home page' },
    },
    { name: 'layout', type: 'blocks', blocks: pageBlocks },
  ],
}
