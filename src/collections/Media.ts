import type { CollectionConfig } from 'payload'

import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { isCloudflareWorker } from '@/lib/runtime'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Storefront',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
  },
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
    // Let browsers keep product images for a day, so repeat visits skip the Worker entirely.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
      return headers
    },
    // Resized copies need sharp, which Cloudflare Workers cannot run.
    ...(isCloudflareWorker
      ? { crop: false, focalPoint: false }
      : {
          imageSizes: [
            { name: 'thumbnail', width: 400, height: 500, position: 'centre' },
            { name: 'card', width: 800, height: 1000, position: 'centre' },
          ],
          adminThumbnail: 'thumbnail',
        }),
  },
}
