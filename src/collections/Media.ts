import type { CollectionConfig } from 'payload'

import { assignSingleTenant } from '@/hooks/assignSingleTenant'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [assignSingleTenant],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: { description: 'Short description of the image for accessibility and SEO' },
    },
  ],
  upload: {
    // Raster only: SVG can carry scripts and would be served from the store's origin.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 500, position: 'centre' },
      { name: 'card', width: 800, height: 1000, position: 'centre' },
    ],
    adminThumbnail: 'thumbnail',
  },
}
