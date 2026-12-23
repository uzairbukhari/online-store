import type { CollectionConfig } from 'payload'

import { assignSingleTenant } from '@/hooks/assignSingleTenant'

// Customer reviews, one list per store. Only approved reviews are public.
// Phase 1 is owner-entered; customer-submitted reviews can use the same collection later.
export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: { singular: 'Review', plural: 'Reviews' },
  admin: {
    group: 'Sell',
    useAsTitle: 'customerName',
    defaultColumns: ['customerName', 'rating', 'body', 'product', 'status', 'featured'],
    listSearchableFields: ['customerName', 'body'],
    description: 'What customers say about your store. Only reviews marked Showing appear in the store.',
  },
  defaultSort: 'sortOrder',
  access: {
    // Signed-in editors see everything (the multi-tenant plugin limits them to their stores).
    read: ({ req }) => (req.user ? true : { status: { equals: 'approved' } }),
  },
  hooks: {
    beforeValidate: [assignSingleTenant],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'customerName', label: 'Customer name', type: 'text', required: true, admin: { description: 'First name and initial is enough, e.g. "Ayesha K."' } },
        { name: 'location', label: 'City (optional)', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'rating', type: 'number', required: true, min: 1, max: 5, defaultValue: 5, admin: { description: 'Stars, 1 to 5', components: { Cell: '/components/admin/cells#RatingCell' } } },
        { name: 'reviewDate', label: 'Date', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
      ],
    },
    {
      name: 'body',
      label: 'What they said',
      type: 'textarea',
      required: true,
      admin: { description: 'Paste it from WhatsApp, Instagram or an email. Keep their words.', rows: 5 },
    },
    {
      name: 'product',
      label: 'Product (optional)',
      type: 'relationship',
      relationTo: 'products',
      admin: { description: 'Also shows this review on that product\'s page.' },
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      admin: { description: 'Optional. A photo from the customer. Get their OK first.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'approved',
      index: true,
      options: [
        { label: 'Showing in store', value: 'approved' },
        { label: 'Waiting for approval', value: 'pending' },
        { label: 'Hidden', value: 'hidden' },
      ],
      admin: { position: 'sidebar', components: { Cell: '/components/admin/cells#ReviewStatusCell' } },
    },
    {
      name: 'featured',
      label: 'Feature on home page',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Shown in the Customer reviews section on the home page.' },
    },
    {
      name: 'verifiedBuyer',
      label: 'Verified buyer',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Tick only if they really ordered.' },
    },
    {
      name: 'sortOrder',
      label: 'Order',
      type: 'number',
      defaultValue: 100,
      admin: { position: 'sidebar', description: 'Smaller numbers show first. Same number: newest first.' },
    },
  ],
}
