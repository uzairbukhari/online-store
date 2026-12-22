import type { CollectionConfig } from 'payload'

import { generateProductEndpoint } from '@/endpoints/generateProduct'
import { assignSingleTenant } from '@/hooks/assignSingleTenant'
import { autoSlug } from '@/hooks/slugify'
import type { Tenant } from '@/payload-types'
import { isHex } from '@/lib/theme'

const PRICE_FIELD = '/components/admin/PriceField#PriceField'
const COLOR_FIELD = '/components/admin/ColorField#ColorField'
const CELLS = '/components/admin/cells'

// Field descriptions double as instructions for Claude when it creates products over MCP,
// so they stay plain strings that read well to people and to Claude.
export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    group: 'Sell',
    useAsTitle: 'title',
    defaultColumns: ['images', 'title', 'price', 'stock', 'status', 'category'],
    listSearchableFields: ['title', 'sku', 'slug'],
    description: 'Everything you sell. Only live products show in the store. Change stock and visibility right in the list.',
    components: {
      beforeListTable: ['/components/admin/products/ProductsToolbar#ProductsToolbar'],
      edit: { beforeDocumentControls: ['/components/admin/ui/BackToList#BackToList'] },
    },
    // The real product page beside the form, drafts included. It refreshes each time you save.
    livePreview: {
      url: async ({ data, req }) => {
        const tenantId = typeof data?.tenant === 'object' ? data.tenant?.id : data?.tenant
        if (!tenantId || !data?.slug) return null
        const tenant = (await req.payload.findByID({ collection: 'tenants', id: tenantId, depth: 0, req }).catch(() => null)) as Tenant | null
        if (!tenant) return null
        return `/next/preview?store=${encodeURIComponent(tenant.slug)}&path=${encodeURIComponent(`/products/${data.slug}`)}`
      },
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  access: {
    read: ({ req }) => (req.user ? true : { status: { equals: 'published' } }),
  },
  endpoints: [generateProductEndpoint],
  hooks: {
    beforeValidate: [assignSingleTenant, autoSlug('title')],
  },
  fields: [
    {
      name: 'aiGenerate',
      type: 'ui',
      admin: {
        disableListColumn: true,
        components: { Field: '/components/admin/products/GenerateWithAI#GenerateWithAI' },
      },
    },
    // Unnamed tabs only group the form; the stored shape is unchanged.
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            { name: 'title', type: 'text', required: true, admin: { placeholder: 'e.g. Linen wrap dress', components: { Cell: `${CELLS}#TitleCell` } } },
            {
              name: 'description',
              type: 'textarea',
              admin: { description: 'Plain text. Blank lines separate paragraphs.', rows: 8 },
            },
          ],
        },
        {
          label: 'Photos',
          fields: [
            {
              name: 'images',
              label: 'Photos',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: {
                description: 'Product photos (media IDs). The first photo is the main one.',
                components: { Cell: `${CELLS}#ThumbCell` },
              },
            },
          ],
        },
        {
          label: 'Price & stock',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'price',
                  type: 'number',
                  required: true,
                  min: 0,
                  admin: {
                    description: "Selling price in the store's currency, e.g. 4999",
                    components: { Field: PRICE_FIELD, Cell: `${CELLS}#PriceCell` },
                  },
                },
                {
                  name: 'compareAtPrice',
                  label: 'Was price',
                  type: 'number',
                  min: 0,
                  validate: (value: number | null | undefined, { siblingData }: { siblingData: unknown }) => {
                    const price = (siblingData as { price?: number | null }).price
                    return value == null || price == null || Number(value) > price
                      ? true
                      : 'Must be higher than the price, or empty'
                  },
                  admin: {
                    description: 'Original price shown struck through. Leave empty if not on sale.',
                    components: { Field: PRICE_FIELD, Cell: `${CELLS}#PriceCell` },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'stock',
                  type: 'number',
                  min: 0,
                  admin: {
                    description: 'Units available. Leave empty for unlimited.',
                    width: '50%',
                    components: { Cell: '/components/admin/products/ProductCells#StockEditCell' },
                  },
                },
                {
                  name: 'sku',
                  label: 'SKU',
                  type: 'text',
                  admin: { description: 'Your own stock code (optional)', width: '50%' },
                },
              ],
            },
          ],
        },
        {
          label: 'Sizes & colors',
          fields: [
            {
              name: 'sizePresets',
              type: 'ui',
              admin: {
                disableListColumn: true,
                components: { Field: '/components/admin/products/SizePresets#SizePresets' },
              },
            },
            {
              name: 'sizes',
              type: 'array',
              labels: { singular: 'Size', plural: 'Sizes' },
              admin: { description: 'Size choices shown to the shopper, e.g. S, M, L or EU 38, EU 39' },
              fields: [{ name: 'value', label: 'Size', type: 'text', required: true }],
            },
            {
              name: 'colors',
              type: 'array',
              labels: { singular: 'Color', plural: 'Colors' },
              admin: { description: 'Color choices shown to the shopper' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true },
                    {
                      name: 'hex',
                      label: 'Swatch',
                      type: 'text',
                      validate: (value: string | null | undefined) =>
                        !value || isHex(value) ? true : 'Use a hex color like #000000',
                      admin: {
                        description: 'Optional swatch color, e.g. #000000',
                        components: { Field: COLOR_FIELD },
                      },
                    },
                  ],
                },
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  admin: {
                    description: 'Optional photo (media ID) in this color. Shown first when the shopper picks it.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'More details',
          fields: [
            {
              name: 'attributes',
              type: 'array',
              labels: { singular: 'Detail', plural: 'Details' },
              admin: {
                description: 'Extra details as name/value pairs, e.g. Material: Leather, Frame: Acetate, Lens: Polarized',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true },
                    { name: 'value', type: 'text', required: true },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'preview',
      type: 'ui',
      admin: {
        position: 'sidebar',
        disableListColumn: true,
        components: { Field: '/components/admin/products/ProductPreview#ProductPreview' },
      },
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
      admin: {
        position: 'sidebar',
        description: 'Only published products appear in the store.',
        components: { Cell: '/components/admin/products/ProductCells#LiveCell' },
      },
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
      admin: { position: 'sidebar', description: 'Category (ID) in the same store.' },
    },
    {
      name: 'slug',
      type: 'text',
      index: true,
      admin: { position: 'sidebar', description: 'URL part. Generated from the title when left empty.' },
    },
  ],
}
