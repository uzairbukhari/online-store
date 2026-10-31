import type { CollectionConfig } from 'payload'

import { pageBlocks } from '@/blocks'
import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { autoSlug } from '@/hooks/slugify'
import type { Tenant } from '@/payload-types'

// Page layouts are a stack of blocks per store. The page with slug "home" is the home page.
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    group: 'Storefront',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    // Edits autosave as a draft and the preview re-renders the real page; shoppers only see published versions.
    livePreview: {
      url: async ({ data, req }) => {
        const tenantId = typeof data?.tenant === 'object' ? data.tenant?.id : data?.tenant
        if (!tenantId) return null
        const tenant = (await req.payload
          .findByID({ collection: 'tenants', id: tenantId, depth: 0, req })
          .catch(() => null)) as Tenant | null
        if (!tenant) return null
        const path = !data.slug || data.slug === 'home' ? '/' : `/${data.slug}`
        return `/next/preview?store=${encodeURIComponent(tenant.slug)}&path=${encodeURIComponent(path)}`
      },
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  versions: {
    drafts: { autosave: { interval: 400 } },
    maxPerDoc: 25,
  },
  access: {
    // Signed-in editors read drafts; everyone else gets published pages only.
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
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
