import type { CollectionConfig, FieldAccess } from 'payload'

import { isLoggedIn, superAdminOnly } from '@/access/roles'
import { restockOnCancel } from '@/hooks/restockOnCancel'

const CELLS = '/components/admin/cells'

// What the shopper ordered and paid is fixed at checkout; only fulfilment details change after.
const fixedAtCheckout: { update: FieldAccess } = { update: () => false }

// Orders are only created by the checkout server action (overrideAccess), never via the API.
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    group: 'Sell',
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'status', 'customerName', 'city', 'paymentStatus', 'total', 'createdAt'],
    listSearchableFields: ['orderNumber', 'customerName', 'phone', 'email', 'city'],
    description: 'Cash on delivery and card orders. Click an order number for a quick look, or change its status right here.',
    components: {
      beforeListTable: ['/components/admin/orders/OrdersToolbar#OrdersToolbar'],
      edit: { beforeDocumentControls: ['/components/admin/ui/BackToList#BackToList'] },
    },
  },
  access: {
    create: () => false,
    delete: superAdminOnly,
    read: isLoggedIn,
    update: isLoggedIn,
  },
  hooks: {
    beforeChange: [restockOnCancel],
  },
  fields: [
    {
      name: 'summary',
      type: 'ui',
      admin: {
        disableListColumn: true,
        components: { Field: '/components/admin/orders/OrderSummary#OrderSummary' },
      },
    },
    {
      name: 'orderNumber',
      label: 'Order',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: fixedAtCheckout,
      // Shown in the receipt header; kept as a list column and search field only.
      admin: { position: 'sidebar', readOnly: true, components: { Field: false, Cell: '/components/admin/orders/OrderCells#OrderNumberCell' } },
    },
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
      admin: {
        position: 'sidebar',
        description: 'Or use the buttons on the receipt.',
        components: { Cell: '/components/admin/orders/OrderCells#OrderStatusCell' },
      },
    },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      defaultValue: 'cod',
      options: [
        { label: 'Cash on delivery', value: 'cod' },
        { label: 'Card (Ziina)', value: 'ziina' },
      ],
      access: fixedAtCheckout,
      admin: { position: 'sidebar', components: { Field: false } },
    },
    {
      name: 'paymentStatus',
      label: 'Payment',
      type: 'select',
      required: true,
      defaultValue: 'not_required',
      index: true,
      options: [
        { label: 'Pay on delivery', value: 'not_required' },
        { label: 'Waiting for payment', value: 'awaiting_payment' },
        { label: 'Paid', value: 'paid' },
        { label: 'Payment failed', value: 'failed' },
        { label: 'Refunded', value: 'refunded' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Card payments update this on their own. Mark Refunded after you refund in Ziina.',
        components: { Cell: `${CELLS}#PaymentCell` },
      },
    },
    {
      name: 'ziinaPaymentIntentId',
      type: 'text',
      index: true,
      access: fixedAtCheckout,
      admin: { position: 'sidebar', readOnly: true, components: { Field: false } },
    },
    {
      name: 'paidAt',
      type: 'date',
      access: fixedAtCheckout,
      admin: { position: 'sidebar', readOnly: true, components: { Field: false } },
    },
    {
      type: 'collapsible',
      label: 'Edit delivery details',
      admin: { initCollapsed: true, description: 'Fix a typo in the address or phone number.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'customerName', label: 'Customer', type: 'text', required: true },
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
      type: 'collapsible',
      label: 'Order record',
      admin: { initCollapsed: true, description: 'Items and amounts as placed at checkout. Read only.' },
      fields: [
        {
          name: 'items',
          type: 'array',
          required: true,
          minRows: 1,
          access: fixedAtCheckout,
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
            { name: 'subtotal', type: 'number', required: true, access: fixedAtCheckout },
            { name: 'shippingFee', type: 'number', required: true, access: fixedAtCheckout },
            { name: 'codFee', type: 'number', required: true, access: fixedAtCheckout },
            {
              name: 'total',
              type: 'number',
              required: true,
              access: fixedAtCheckout,
              admin: { components: { Cell: `${CELLS}#OrderMoneyCell` } },
            },
            { name: 'currency', type: 'text', required: true, access: fixedAtCheckout },
          ],
        },
      ],
    },
  ],
}
