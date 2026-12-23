import { validateHref } from '@/lib/social'
import type { Block, Field } from 'payload'

const options = (values: string[]) => values.map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }))

const intro = { name: 'intro', label: 'Line under the heading', type: 'textarea' } as const satisfies Field

export const HeroBlock: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  fields: [
    { name: 'eyebrow', type: 'text', admin: { description: 'Small label above the heading, e.g. "Eid Collection 2026"' } },
    { name: 'heading', type: 'text', required: true },
    { name: 'subheading', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    {
      type: 'row',
      fields: [
        {
          name: 'layout',
          type: 'select',
          defaultValue: 'full',
          options: [
            { label: 'Full-width image', value: 'full' },
            { label: 'Split (text beside image)', value: 'split' },
          ],
        },
        { name: 'height', type: 'select', defaultValue: 'tall', options: options(['medium', 'tall', 'screen']) },
        {
          name: 'overlay',
          type: 'select',
          defaultValue: 'medium',
          options: [
            ...options(['none', 'light', 'medium', 'dark']),
            { label: 'Fade (dark text, for bright photos)', value: 'fade' },
          ],
          admin: { description: 'Keeps text readable over a full-width image' },
        },
        {
          name: 'align',
          type: 'select',
          defaultValue: 'left',
          options: options(['left', 'center']),
          admin: { description: 'Stores on the Studio look always center it' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', type: 'text', defaultValue: 'Shop now' },
        { name: 'ctaHref', type: 'text', defaultValue: '/products' },
        { name: 'secondaryLabel', type: 'text' },
        { name: 'secondaryHref', type: 'text' },
      ],
    },
  ],
}

export const ProductGridBlock: Block = {
  slug: 'productGrid',
  interfaceName: 'ProductGridBlock',
  fields: [
    { name: 'heading', type: 'text' },
    intro,
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    {
      type: 'row',
      fields: [
        {
          name: 'layout',
          type: 'select',
          defaultValue: 'grid',
          options: [
            { label: 'Grid', value: 'grid' },
            { label: 'Moving gallery', value: 'carousel' },
          ],
        },
        { name: 'featuredOnly', type: 'checkbox', defaultValue: false },
        { name: 'limit', type: 'number', defaultValue: 8, min: 1, max: 48 },
        {
          name: 'columns',
          type: 'select',
          defaultValue: '4',
          options: ['2', '3', '4'].map((value) => ({ label: value, value })),
          admin: { condition: (_, block) => block?.layout !== 'carousel' },
        },
      ],
    },
  ],
}

export const CategoryListBlock: Block = {
  slug: 'categoryList',
  interfaceName: 'CategoryListBlock',
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Shop by category' },
    intro,
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'tiles',
      options: [
        { label: 'Photo tiles', value: 'tiles' },
        { label: 'Numbered list', value: 'list' },
      ],
    },
    {
      name: 'picks',
      label: 'Only show these',
      type: 'array',
      maxRows: 4,
      labels: { singular: 'Category', plural: 'Categories' },
      admin: {
        description: 'Up to four categories as tall photos, each with its own name if you like. Leave empty to show every category.',
        condition: (_, siblingData) => siblingData?.layout !== 'list',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'category', type: 'relationship', relationTo: 'categories', required: true },
            { name: 'label', label: 'Name on the photo', type: 'text', admin: { description: 'Empty uses the category name' } },
          ],
        },
      ],
    },
  ],
}

export const BannerBlock: Block = {
  slug: 'banner',
  interfaceName: 'BannerBlock',
  fields: [
    { name: 'text', type: 'text', required: true },
    { name: 'href', type: 'text', validate: validateHref },
    {
      name: 'style',
      type: 'select',
      defaultValue: 'accent',
      options: ['accent', 'primary', 'subtle'].map((value) => ({ label: value, value })),
    },
    { name: 'marquee', label: 'Scroll the text continuously', type: 'checkbox', defaultValue: false },
  ],
}

export const TextBlock: Block = {
  slug: 'text',
  interfaceName: 'TextBlock',
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'textarea', required: true },
  ],
}

export const PromoBlock: Block = {
  slug: 'promo',
  interfaceName: 'PromoBlock',
  labels: { singular: 'Promo (image + text)', plural: 'Promos' },
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'eyebrow', type: 'text' },
    { name: 'heading', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', type: 'text', defaultValue: 'Shop now' },
        { name: 'ctaHref', type: 'text', defaultValue: '/products' },
        { name: 'imageSide', type: 'select', defaultValue: 'left', options: options(['left', 'right']) },
        {
          name: 'tone',
          type: 'select',
          defaultValue: 'tint',
          options: [
            { label: 'Plain', value: 'plain' },
            { label: 'Accent tint', value: 'tint' },
            { label: 'Dark', value: 'dark' },
          ],
        },
      ],
    },
  ],
}

export const FEATURE_ICONS = ['truck', 'cash', 'return', 'star', 'shield', 'sparkle', 'heart', 'chat'] as const

export const FeaturesBlock: Block = {
  slug: 'features',
  interfaceName: 'FeaturesBlock',
  labels: { singular: 'Selling points', plural: 'Selling points' },
  fields: [
    { name: 'heading', type: 'text' },
    {
      name: 'items',
      type: 'array',
      minRows: 1,
      maxRows: 4,
      admin: { description: 'Store settings such as {{free_shipping}}, {{shipping_fee}} and {{cod_fee}} can be used in both lines.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'icon', type: 'select', defaultValue: 'sparkle', options: options([...FEATURE_ICONS]) },
            { name: 'title', type: 'text', required: true },
          ],
        },
        { name: 'text', type: 'text' },
      ],
    },
  ],
}

export const TestimonialsBlock: Block = {
  slug: 'testimonials',
  interfaceName: 'TestimonialsBlock',
  labels: { singular: 'Customer reviews', plural: 'Customer reviews' },
  fields: [
    { name: 'eyebrow', type: 'text', admin: { description: 'Small label above the title, e.g. "Reviews"' } },
    { name: 'heading', type: 'text', defaultValue: 'Loved by our customers' },
    intro,
    {
      type: 'row',
      fields: [
        {
          name: 'source',
          label: 'Which reviews',
          type: 'select',
          defaultValue: 'featured',
          options: [
            { label: 'Reviews I starred for the home page', value: 'featured' },
            { label: 'Newest reviews with 4 or 5 stars', value: 'latest' },
          ],
        },
        {
          name: 'layout',
          type: 'select',
          defaultValue: 'cards',
          options: [
            { label: 'Cards', value: 'cards' },
            { label: 'Sliding row', value: 'row' },
            { label: 'Spotlight (one at a time)', value: 'spotlight' },
          ],
        },
        { name: 'limit', label: 'How many to show', type: 'number', defaultValue: 6, min: 1, max: 12 },
        { name: 'showSummary', label: 'Show average rating', type: 'checkbox', defaultValue: true },
      ],
    },
    {
      name: 'items',
      label: 'Older quotes typed in by hand',
      type: 'array',
      maxRows: 6,
      admin: {
        initCollapsed: true,
        description: 'Only used when you have no reviews yet. Add real reviews under Reviews instead.',
      },
      fields: [
        { name: 'quote', type: 'textarea', required: true },
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true },
            { name: 'location', type: 'text' },
          ],
        },
      ],
    },
  ],
}

export const StatementBlock: Block = {
  slug: 'statement',
  interfaceName: 'StatementBlock',
  labels: { singular: 'Statement', plural: 'Statements' },
  fields: [
    {
      name: 'text',
      type: 'textarea',
      required: true,
      admin: { description: 'A few large sentences about the store. The words light up as shoppers scroll.' },
    },
  ],
}

export const StatsBlock: Block = {
  slug: 'stats',
  interfaceName: 'StatsBlock',
  labels: { singular: 'Key numbers', plural: 'Key numbers' },
  fields: [
    {
      name: 'items',
      type: 'array',
      minRows: 1,
      maxRows: 4,
      admin: {
        description:
          'Write {{pieces}}, {{collections}}, {{from_price}} or {{free_shipping}} to show the store\'s real, current number.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'value', type: 'text', required: true },
            { name: 'label', type: 'text', required: true },
          ],
        },
      ],
    },
  ],
}

export const FaqBlock: Block = {
  slug: 'faq',
  interfaceName: 'FaqBlock',
  labels: { singular: 'Questions and answers', plural: 'Questions and answers' },
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Questions' },
    intro,
    {
      name: 'items',
      type: 'array',
      minRows: 1,
      maxRows: 12,
      admin: { description: 'Store settings such as {{free_shipping}}, {{shipping_fee}} and {{email}} can be used in answers.' },
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
    },
  ],
}

export const pageBlocks: Block[] = [
  HeroBlock,
  BannerBlock,
  FeaturesBlock,
  CategoryListBlock,
  ProductGridBlock,
  PromoBlock,
  TestimonialsBlock,
  TextBlock,
  StatementBlock,
  StatsBlock,
  FaqBlock,
]
