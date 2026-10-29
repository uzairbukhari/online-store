import type { CollectionConfig } from 'payload'

import { isLoggedIn } from '@/access/roles'

// Orders are only created by the checkout server action (overrideAccess), never via the API.
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'customerName', 'total', 'status', 'createdAt'],
  },
  access: {
    create: () => false,
    delete: isLoggedIn,
    read: isLoggedIn,
    update: isLoggedIn,
  },
  fields: [
    { name: 'orderNumber', type: 'text', required: true, unique: true, index: true },
    {
      name: 'accessToken',
      type: 'text',
      required: true,
      index: true,
      admin: { hidden: true },
      access: { read: () => false },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((value) => ({
        label: value[0].toUpperCase() + value.slice(1),
        value,
      })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      defaultValue: 'cod',
      options: [{ label: 'Cash on delivery', value: 'cod' }],
      admin: { position: 'sidebar' },
    },
    {
      type: 'collapsible',
      label: 'Customer',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'customerName', type: 'text', required: true },
            { name: 'phone', type: 'text', required: true },
            { name: 'email', type: 'email' },
          ],
        },
        { name: 'address', type: 'textarea', required: true },
        {
          type: 'row',
          fields: [
            { name: 'city', type: 'text', required: true },
            { name: 'country', type: 'text', required: true },
          ],
        },
        { name: 'notes', type: 'textarea' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products' },
        {
          type: 'row',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'size', type: 'text' },
            { name: 'color', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'unitPrice', type: 'number', required: true },
            { name: 'quantity', type: 'number', required: true, min: 1 },
            { name: 'lineTotal', type: 'number', required: true },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'subtotal', type: 'number', required: true },
        { name: 'shippingFee', type: 'number', required: true },
        { name: 'codFee', type: 'number', required: true },
        { name: 'total', type: 'number', required: true },
        { name: 'currency', type: 'text', required: true },
      ],
    },
  ],
}
