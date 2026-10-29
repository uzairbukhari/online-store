import type { Block } from 'payload'

export const HeroBlock: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'subheading', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', type: 'text', defaultValue: 'Shop now' },
        { name: 'ctaHref', type: 'text', defaultValue: '/products' },
        {
          name: 'align',
          type: 'select',
          defaultValue: 'left',
          options: ['left', 'center'].map((value) => ({ label: value, value })),
        },
      ],
    },
  ],
}

export const ProductGridBlock: Block = {
  slug: 'productGrid',
  interfaceName: 'ProductGridBlock',
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    {
      type: 'row',
      fields: [
        { name: 'featuredOnly', type: 'checkbox', defaultValue: false },
        { name: 'limit', type: 'number', defaultValue: 8, min: 1, max: 48 },
        {
          name: 'columns',
          type: 'select',
          defaultValue: '4',
          options: ['2', '3', '4'].map((value) => ({ label: value, value })),
        },
      ],
    },
  ],
}

export const CategoryListBlock: Block = {
  slug: 'categoryList',
  interfaceName: 'CategoryListBlock',
  fields: [{ name: 'heading', type: 'text', defaultValue: 'Shop by category' }],
}

export const BannerBlock: Block = {
  slug: 'banner',
  interfaceName: 'BannerBlock',
  fields: [
    { name: 'text', type: 'text', required: true },
    { name: 'href', type: 'text' },
    {
      name: 'style',
      type: 'select',
      defaultValue: 'accent',
      options: ['accent', 'primary', 'subtle'].map((value) => ({ label: value, value })),
    },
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

export const pageBlocks: Block[] = [HeroBlock, BannerBlock, CategoryListBlock, ProductGridBlock, TextBlock]
