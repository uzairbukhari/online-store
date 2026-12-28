import { ValidationError, type CollectionConfig } from 'payload'

import type { FieldAccess } from 'payload'

import { isLoggedIn, isSuperAdmin, superAdminOnly } from '@/access/roles'
import { createStoreEndpoint } from '@/endpoints/createStore'
import { connectZiina } from '@/lib/payments'
import { SOCIAL_OPTIONS, validateHref, validateSocialUrl, whatsappDigits } from '@/lib/social'
import { canEditStore, normalizeHost } from '@/lib/tenant'
import {
  BUTTON_OPTIONS,
  CARD_OPTIONS,
  FONT_OPTIONS,
  HEADER_OPTIONS,
  MOTION_OPTIONS,
  hasOwnLayout,
  PRESET_OPTIONS,
  presetOf,
  SURFACE_OPTIONS,
} from '@/lib/theme'

const COLOR_FIELD = '/components/admin/ColorField#ColorField'
const CHOICE_FIELD = '/components/admin/ChoiceField#ChoiceField'
const FONT_FIELD = '/components/admin/FontField#FontField'

// Payment settings change only for people who manage that store.
const storeEditorOnly: FieldAccess = ({ req, id }) => canEditStore(req.user, Number(id))

// One document per store. Everything a store looks like and charges lives here.
export const Tenants: CollectionConfig = {
  slug: 'tenants',
  labels: { singular: 'Store', plural: 'Stores' },
  admin: {
    group: 'Storefront',
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'currency'],
    // The real storefront beside the form, restyled live as theme fields change.
    livePreview: {
      url: ({ data }) => (data?.slug ? `/next/preview?store=${encodeURIComponent(data.slug)}&path=/` : null),
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  access: {
    create: superAdminOnly,
    delete: superAdminOnly,
    read: isLoggedIn,
    update: isLoggedIn,
  },
  endpoints: [createStoreEndpoint],
  hooks: {
    beforeChange: [connectZiina],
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
    {
      type: 'tabs',
      tabs: [
        {
          label: 'General',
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
            { name: 'tagline', type: 'text' },
            {
              type: 'row',
              fields: [
                { name: 'logo', type: 'upload', relationTo: 'media' },
                {
                  name: 'icon',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { description: 'Square image (e.g. 512×512 PNG) shown in the browser tab' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'announcement',
                  type: 'text',
                  admin: { description: 'Scrolling strip above the header, e.g. "Free delivery over Rs 10,000"' },
                },
                { name: 'announcementHref', label: 'Announcement link', type: 'text', validate: validateHref },
              ],
            },
            {
              name: 'homeHero',
              label: 'Home page hero text',
              type: 'group',
              admin: { description: 'Text on the big banner at the top of the home page. Leave a box empty to use the home page content as designed.' },
              fields: [
                { name: 'eyebrow', type: 'text', admin: { description: 'Small label above the heading, e.g. "New Collection"' } },
                { name: 'heading', type: 'text' },
                { name: 'subheading', type: 'text' },
                {
                  type: 'row',
                  fields: [
                    { name: 'ctaLabel', label: 'Main button text', type: 'text' },
                    { name: 'secondaryLabel', label: 'Second button text', type: 'text' },
                  ],
                },
              ],
            },
            {
              name: 'domains',
              type: 'array',
              // Only super admins route hostnames, so a store admin cannot claim another store's domain.
              access: { create: isSuperAdmin, update: isSuperAdmin },
              admin: { description: 'Hostnames that serve this store, e.g. www.mydresses.com' },
              fields: [{ name: 'domain', type: 'text', required: true }],
            },
          ],
        },
        {
          label: 'Design',
          description: 'Turn on Live Preview (top right) to see the real store restyle as you edit.',
          fields: [
            {
              name: 'themeStudio',
              type: 'ui',
              admin: { components: { Field: '/components/admin/ThemeStudio#ThemeStudio' } },
            },
            {
              name: 'preset',
              type: 'select',
              defaultValue: 'classic',
              options: PRESET_OPTIONS,
              admin: { hidden: true },
            },
            {
              type: 'collapsible',
              label: 'Colors',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'primaryColor', type: 'text', defaultValue: '#111111', admin: { components: { Field: COLOR_FIELD } } },
                    { name: 'accentColor', type: 'text', defaultValue: '#c0306a', admin: { components: { Field: COLOR_FIELD } } },
                    { name: 'backgroundColor', type: 'text', defaultValue: '#ffffff', admin: { components: { Field: COLOR_FIELD } } },
                    { name: 'textColor', type: 'text', defaultValue: '#1a1a1a', admin: { components: { Field: COLOR_FIELD } } },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Typography',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'headingFont',
                      type: 'select',
                      options: FONT_OPTIONS,
                      defaultValue: 'Playfair Display',
                      admin: { components: { Field: FONT_FIELD } },
                    },
                    {
                      name: 'bodyFont',
                      type: 'select',
                      options: FONT_OPTIONS,
                      defaultValue: 'Inter',
                      admin: { components: { Field: FONT_FIELD } },
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Shape and style',
              fields: [
                {
                  name: 'radius',
                  label: 'Corners',
                  type: 'select',
                  defaultValue: 'md',
                  options: [
                    { label: 'Square', value: 'none' },
                    { label: 'Small', value: 'sm' },
                    { label: 'Medium', value: 'md' },
                    { label: 'Large', value: 'lg' },
                    { label: 'Pill', value: 'full' },
                  ],
                  admin: { components: { Field: CHOICE_FIELD } },
                },
                { name: 'surface', type: 'select', defaultValue: 'solid', options: SURFACE_OPTIONS, admin: { components: { Field: CHOICE_FIELD } } },
                { name: 'headerStyle', label: 'Header', type: 'select', defaultValue: 'solid', options: HEADER_OPTIONS, admin: { components: { Field: CHOICE_FIELD } } },
                { name: 'buttonStyle', label: 'Buttons', type: 'select', defaultValue: 'solid', options: BUTTON_OPTIONS, admin: { components: { Field: CHOICE_FIELD } } },
                { name: 'cardStyle', label: 'Product cards', type: 'select', defaultValue: 'minimal', options: CARD_OPTIONS, admin: { components: { Field: CHOICE_FIELD } } },
                {
                  name: 'motion',
                  type: 'select',
                  defaultValue: 'subtle',
                  options: MOTION_OPTIONS,
                  admin: {
                    components: { Field: CHOICE_FIELD },
                    description: 'Shoppers whose device asks for reduced motion never see animations.',
                  },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Home page and footer',
              admin: { condition: (data) => hasOwnLayout(presetOf(data ?? {})) },
              fields: [
                {
                  name: 'openingAnimation',
                  type: 'checkbox',
                  defaultValue: true,
                  admin: {
                    condition: (data) => data?.preset === 'studio',
                    description: 'Shows the store name for a second when a shopper first opens the home page.',
                  },
                },
                {
                  name: 'footerHeading',
                  type: 'text',
                  admin: { description: 'Large line in the footer. Leave empty for the standard one.' },
                },
              ],
            },
          ],
        },
        {
          label: 'Social',
          fields: [
            {
              name: 'socials',
              label: 'Social links',
              type: 'array',
              admin: { description: 'Shown as icons in the footer and mobile menu' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'platform', type: 'select', required: true, options: SOCIAL_OPTIONS, admin: { width: '30%' } },
                    {
                      name: 'url',
                      type: 'text',
                      required: true,
                      validate: validateSocialUrl,
                      admin: { width: '70%', placeholder: 'https://instagram.com/yourstore' },
                    },
                  ],
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'WhatsApp chat button',
              fields: [
                { name: 'whatsappButton', label: 'Show floating WhatsApp button', type: 'checkbox', defaultValue: false },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'whatsappNumber',
                      type: 'text',
                      admin: { description: 'With country code, e.g. +92 300 1234567', placeholder: '+92 300 1234567' },
                      validate: (value: unknown) =>
                        !value || whatsappDigits(value) ? true : 'Enter the number with country code, e.g. +92 300 1234567',
                    },
                    {
                      name: 'whatsappMessage',
                      type: 'text',
                      defaultValue: 'Hi! I have a question about your products.',
                      admin: { description: 'Pre-filled message when a shopper opens the chat' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Reviews',
          fields: [
            {
              name: 'reviewsOnProductPages',
              label: 'Show reviews on product pages',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Stars under the product name and a Reviews area lower down the page.' },
            },
          ],
        },
        {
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
            {
              type: 'collapsible',
              label: 'Card payments (Ziina)',
              admin: {
                initCollapsed: true,
                description:
                  'Shoppers pay by card, Apple Pay or Google Pay on Ziina\'s own page and the money goes to your Ziina account. AED stores only.',
              },
              fields: [
                {
                  name: 'ziinaEnabled',
                  label: 'Card payments with Ziina enabled',
                  type: 'checkbox',
                  defaultValue: false,
                  access: { update: storeEditorOnly },
                },
                {
                  name: 'ziinaTestMode',
                  label: 'Test mode',
                  type: 'checkbox',
                  defaultValue: true,
                  access: { update: storeEditorOnly },
                  admin: { description: 'Any card works and no money moves. Turn off to take real payments.' },
                },
                {
                  name: 'ziinaApiKeyInput',
                  label: 'Ziina API key',
                  type: 'text',
                  virtual: true,
                  access: { update: storeEditorOnly },
                  admin: {
                    // Payload makes virtual fields read only in the admin unless this is set explicitly.
                    readOnly: false,
                    autoComplete: 'off',
                    description:
                      'Get it at ziina.com/business/connect (choose "Other builder or custom"). Ziina shows it once, so paste it here straight away. Paste a new one to replace it. It is stored encrypted and never shown again. Each Ziina account can be connected to one store only.',
                  },
                },
                {
                  name: 'ziinaKeyHint',
                  label: 'Connected key',
                  type: 'text',
                  admin: { readOnly: true },
                },
                {
                  name: 'ziinaApiKeyEncrypted',
                  type: 'text',
                  // Never returned by the API. The connectZiina hook overwrites whatever a client sends here.
                  access: { read: () => false },
                  admin: { hidden: true },
                },
                {
                  name: 'ziinaWebhookSecret',
                  type: 'text',
                  // Never returned by the API. The connectZiina hook overwrites whatever a client sends here.
                  access: { read: () => false },
                  admin: { hidden: true },
                },
              ],
            },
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
    },
  ],
}
