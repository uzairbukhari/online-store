import type { CollectionConfig } from 'payload'

import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { autoSlug } from '@/hooks/slugify'

// Field descriptions double as instructions for Claude when it creates products over MCP.
export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'price', 'stock', 'status', 'category'],
  },
  access: {
    read: ({ req }) => (req.user ? true : { status: { equals: 'published' } }),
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
      admin: { position: 'sidebar', description: 'URL part. Generated from the title when left empty.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft (hidden)', value: 'draft' },
        { label: 'Published (visible in store)', value: 'published' },
      ],
      admin: { position: 'sidebar', description: 'Only published products appear in the store.' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Show on the home page featured grid.' },
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      admin: { position: 'sidebar', description: 'ID of a category in the same store.' },
    },
    {
      name: 'description',
      type: 'textarea',
      admin: { description: 'Plain text. Blank lines separate paragraphs.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          type: 'number',
          required: true,
          min: 0,
          admin: { description: "Selling price in the store's currency, e.g. 4999" },
        },
        {
          name: 'compareAtPrice',
          type: 'number',
          min: 0,
          admin: { description: 'Original price shown struck through. Leave empty if not on sale.' },
        },
        {
          name: 'stock',
          type: 'number',
          min: 0,
          admin: { description: 'Units available. Leave empty for unlimited.' },
        },
        { name: 'sku', type: 'text' },
      ],
    },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      admin: { description: 'Media IDs. First image is the main photo.' },
    },
    {
      name: 'sizes',
      type: 'array',
      admin: { description: 'Size choices shown to the shopper, e.g. S, M, L or EU 38, EU 39' },
      fields: [{ name: 'value', type: 'text', required: true }],
    },
    {
      name: 'colors',
      type: 'array',
      admin: { description: 'Color choices shown to the shopper' },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'hex', type: 'text', admin: { description: 'Optional swatch color, e.g. #000000' } },
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'Optional media ID of a photo in this color. Shown first when the shopper picks it.' },
        },
      ],
    },
    {
      name: 'attributes',
      type: 'array',
      admin: {
        description: 'Extra details as name/value pairs, e.g. Material: Leather, Frame: Acetate, Lens: Polarized',
      },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
  ],
}
