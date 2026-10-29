import { ValidationError, type CollectionConfig } from 'payload'

import { isLoggedIn, isSuperAdmin, superAdminOnly } from '@/access/roles'
import { normalizeHost } from '@/lib/tenant'
import { FONT_OPTIONS } from '@/lib/theme'

const COLOR_FIELD = '/components/admin/ColorField#ColorField'

// One document per store. Everything a store looks like and charges lives here.
export const Tenants: CollectionConfig = {
  slug: 'tenants',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'currency'],
  },
  access: {
    create: superAdminOnly,
    delete: superAdminOnly,
    read: isLoggedIn,
    update: isLoggedIn,
  },
  hooks: {
    beforeValidate: [
      // Normalize domains and keep each one owned by a single store.
      async ({ data, originalDoc, req }) => {
        if (!data?.domains) return data
        data.domains = data.domains.map((row: { domain: string }) => ({ ...row, domain: normalizeHost(row.domain) }))
        const domains = data.domains.map((row: { domain: string }) => row.domain).filter(Boolean)
        if (new Set(domains).size !== domains.length) throw new ValidationError({ errors: [{ message: 'Duplicate domain', path: 'domains' }] })
        if (domains.length) {
          const clash = await req.payload.find({
            collection: 'tenants',
            where: {
              and: [
                { 'domains.domain': { in: domains } },
                ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
              ],
            },
            limit: 1,
            depth: 0,
            req,
          })
          if (clash.totalDocs) {
            throw new ValidationError({ errors: [{ message: 'Domain is already used by another store', path: 'domains' }] })
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: { update: isSuperAdmin },
      admin: { description: 'Used for local dev hosts, e.g. "dresses" serves dresses.localhost:3000' },
    },
    {
      name: 'domains',
      type: 'array',
      // Only super admins route hostnames, so a store admin cannot claim another store's domain.
      access: { create: isSuperAdmin, update: isSuperAdmin },
      admin: { description: 'Hostnames that serve this store, e.g. www.mydresses.com' },
      fields: [{ name: 'domain', type: 'text', required: true }],
    },
    { name: 'tagline', type: 'text' },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    {
      name: 'icon',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Square image (e.g. 512×512 PNG) shown in the browser tab' },
    },
    {
      type: 'collapsible',
      label: 'Theme',
      fields: [
        { name: 'themePreview', type: 'ui', admin: { components: { Field: '/components/admin/ThemePreview#ThemePreview' } } },
        {
          type: 'row',
          fields: [
            { name: 'primaryColor', type: 'text', defaultValue: '#111111', admin: { components: { Field: COLOR_FIELD } } },
            { name: 'accentColor', type: 'text', defaultValue: '#c0306a', admin: { components: { Field: COLOR_FIELD } } },
            { name: 'backgroundColor', type: 'text', defaultValue: '#ffffff', admin: { components: { Field: COLOR_FIELD } } },
            { name: 'textColor', type: 'text', defaultValue: '#1a1a1a', admin: { components: { Field: COLOR_FIELD } } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'headingFont', type: 'select', options: FONT_OPTIONS, defaultValue: 'Playfair Display' },
            { name: 'bodyFont', type: 'select', options: FONT_OPTIONS, defaultValue: 'Inter' },
            {
              name: 'radius',
              type: 'select',
              defaultValue: 'md',
              options: [
                { label: 'Square', value: 'none' },
                { label: 'Small', value: 'sm' },
                { label: 'Medium', value: 'md' },
                { label: 'Large', value: 'lg' },
                { label: 'Pill', value: 'full' },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Checkout',
      fields: [
        {
          name: 'currency',
          type: 'text',
          required: true,
          defaultValue: 'PKR',
          admin: { description: 'ISO 4217 code, e.g. PKR, USD, AED' },
        },
        { name: 'locale', type: 'text', defaultValue: 'en-PK' },
        { name: 'codEnabled', label: 'Cash on delivery enabled', type: 'checkbox', defaultValue: true },
        { name: 'codFee', label: 'Cash on delivery fee', type: 'number', defaultValue: 0, min: 0 },
        { name: 'shippingFee', type: 'number', defaultValue: 0, min: 0 },
        {
          name: 'freeShippingThreshold',
          type: 'number',
          min: 0,
          admin: { description: 'Subtotal at or above this ships free. Leave empty to disable.' },
        },
        {
          name: 'notificationEmail',
          type: 'email',
          admin: { description: 'New order alerts are sent here' },
        },
      ],
    },
  ],
}
