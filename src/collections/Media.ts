import type { CollectionConfig, Field } from 'payload'

import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { isCloudflareWorker } from '@/lib/runtime'

// Payload adds these two itself wherever it can resize images. The Worker cannot, so there they are plain
// boxes over the same columns, and wide photos can still be aimed at the part that matters.
const percent = { type: 'number', min: 0, max: 100, defaultValue: 50 } as const
const focus: Field = {
  type: 'row',
  fields: [
    { ...percent, name: 'focalX', label: 'Focus: left to right (%)', admin: { description: '0 keeps the left edge in view, 100 the right' } },
    {
      ...percent,
      name: 'focalY',
      label: 'Focus: top to bottom (%)',
      admin: { description: 'Used when the photo is cropped wide, such as at the top of the home page. 0 keeps the top in view, 100 the bottom' },
    },
  ],
}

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
    ...(isCloudflareWorker ? [focus] : []),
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
