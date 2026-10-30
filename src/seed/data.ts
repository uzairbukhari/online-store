import type { PresetName } from '@/lib/theme'
import type { Tenant } from '@/payload-types'

// Demo data for the four stores. Products have no images; add them later (e.g. via Claude MCP).
type SeedProduct = {
  title: string
  category: string
  price: number
  compareAtPrice?: number
  stock?: number
  featured?: boolean
  description: string
  sizes?: string[]
  colors?: { name: string; hex: string }[]
  attributes?: { name: string; value: string }[]
}

export type SeedStore = {
  name: string
  slug: string
  tagline: string
  // Style preset; its colors and fonts replace `theme` when set.
  preset?: PresetName
  theme: {
    primaryColor: string
    accentColor: string
    backgroundColor: string
    textColor: string
    headingFont: NonNullable<Tenant['headingFont']>
    bodyFont: NonNullable<Tenant['bodyFont']>
    radius: NonNullable<Tenant['radius']>
  }
  categories: string[]
  products: SeedProduct[]
}

const clothingSizes = ['XS', 'S', 'M', 'L', 'XL']
const shoeSizes = ['EU 36', 'EU 37', 'EU 38', 'EU 39', 'EU 40', 'EU 41']

export const seedStores: SeedStore[] = [
  {
    name: 'Maison Dress',
    slug: 'dresses',
    preset: 'aurora',
    tagline: 'Dresses for every occasion',
    theme: {
      primaryColor: '#2b1d24',
      accentColor: '#b8476a',
      backgroundColor: '#fffaf7',
      textColor: '#2b1d24',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'DM Sans',
      radius: 'none',
    },
    categories: ['Maxi Dresses', 'Party Wear', 'Casual'],
    products: [
      {
        title: 'Rosette Silk Maxi Dress',
        category: 'Maxi Dresses',
        price: 8999,
        compareAtPrice: 11999,
        stock: 12,
        featured: true,
        description: 'Flowing silk-blend maxi with a soft rosette print.\n\nLined bodice, adjustable straps, side zip.',
        sizes: clothingSizes,
        colors: [
          { name: 'Blush', hex: '#e8b4b8' },
          { name: 'Ivory', hex: '#f4efe6' },
        ],
        attributes: [
          { name: 'Fabric', value: 'Silk blend' },
          { name: 'Care', value: 'Dry clean' },
        ],
      },
      {
        title: 'Midnight Sequin Gown',
        category: 'Party Wear',
        price: 15999,
        stock: 4,
        featured: true,
        description: 'Floor-length gown with hand-placed sequins and a modest open back.',
        sizes: clothingSizes,
        colors: [{ name: 'Navy', hex: '#1d2340' }],
      },
      {
        title: 'Linen Day Dress',
        category: 'Casual',
        price: 4499,
        featured: true,
        description: 'Breathable linen dress with pockets. Easy to wear from morning to evening.',
        sizes: clothingSizes,
        colors: [
          { name: 'Sage', hex: '#a3b18a' },
          { name: 'Sand', hex: '#d6c4a8' },
        ],
      },
    ],
  },
  {
    name: 'Carry & Co',
    slug: 'bags',
    preset: 'noir',
    tagline: 'Bags made to carry your day',
    theme: {
      primaryColor: '#3b2a1e',
      accentColor: '#c27c3a',
      backgroundColor: '#faf6f0',
      textColor: '#2a1f17',
      headingFont: 'Playfair Display',
      bodyFont: 'Inter',
      radius: 'sm',
    },
    categories: ['Totes', 'Crossbody', 'Clutches'],
    products: [
      {
        title: 'Everyday Leather Tote',
        category: 'Totes',
        price: 12999,
        stock: 10,
        featured: true,
        description: 'Roomy tote in full-grain leather with an inside zip pocket. Fits a 14" laptop.',
        colors: [
          { name: 'Tan', hex: '#b5835a' },
          { name: 'Black', hex: '#111111' },
        ],
        attributes: [
          { name: 'Material', value: 'Full-grain leather' },
          { name: 'Size', value: '38 × 30 × 14 cm' },
        ],
      },
      {
        title: 'Mini Quilted Crossbody',
        category: 'Crossbody',
        price: 6999,
        compareAtPrice: 8499,
        featured: true,
        description: 'Compact quilted bag with an adjustable chain strap.',
        colors: [{ name: 'Cream', hex: '#efe6d8' }],
      },
      {
        title: 'Pearl Evening Clutch',
        category: 'Clutches',
        price: 5499,
        stock: 6,
        featured: true,
        description: 'Hard-case clutch with faux pearl detailing and a detachable chain.',
      },
    ],
  },
  {
    name: 'Step Studio',
    slug: 'shoes',
    preset: 'editorial',
    tagline: 'Comfort that walks with you',
    theme: {
      primaryColor: '#111111',
      accentColor: '#e4572e',
      backgroundColor: '#ffffff',
      textColor: '#111111',
      headingFont: 'Montserrat',
      bodyFont: 'Inter',
      radius: 'lg',
    },
    categories: ['Heels', 'Flats', 'Sneakers'],
    products: [
      {
        title: 'Block Heel Pump',
        category: 'Heels',
        price: 7499,
        stock: 15,
        featured: true,
        description: 'Comfortable 6 cm block heel with a cushioned insole.',
        sizes: shoeSizes,
        colors: [
          { name: 'Nude', hex: '#d9b99b' },
          { name: 'Black', hex: '#111111' },
        ],
      },
      {
        title: 'Soft Ballet Flat',
        category: 'Flats',
        price: 3999,
        featured: true,
        description: 'Flexible sole and soft lining for all-day wear.',
        sizes: shoeSizes,
        colors: [{ name: 'Blush', hex: '#e8b4b8' }],
      },
      {
        title: 'Cloud Knit Sneaker',
        category: 'Sneakers',
        price: 8999,
        compareAtPrice: 9999,
        stock: 20,
        featured: true,
        description: 'Lightweight knit sneaker with a foam sole.',
        sizes: shoeSizes,
        colors: [{ name: 'White', hex: '#f5f5f5' }],
      },
    ],
  },
  {
    name: 'Lumen Eyewear',
    slug: 'glasses',
    tagline: 'See and be seen',
    theme: {
      primaryColor: '#0f2a3d',
      accentColor: '#1f8a8a',
      backgroundColor: '#f7fafb',
      textColor: '#0f1d26',
      headingFont: 'Poppins',
      bodyFont: 'DM Sans',
      radius: 'full',
    },
    categories: ['Sunglasses', 'Optical Frames'],
    products: [
      {
        title: 'Cat-Eye Polarized Sunglasses',
        category: 'Sunglasses',
        price: 5999,
        stock: 25,
        featured: true,
        description: 'Bold cat-eye silhouette with UV400 polarized lenses.',
        colors: [
          { name: 'Tortoise', hex: '#6b4226' },
          { name: 'Black', hex: '#111111' },
        ],
        attributes: [
          { name: 'Frame', value: 'Acetate' },
          { name: 'Lens', value: 'Polarized, UV400' },
        ],
      },
      {
        title: 'Round Wire Frames',
        category: 'Optical Frames',
        price: 4999,
        featured: true,
        description: 'Lightweight metal frames, ready for prescription lenses.',
        colors: [{ name: 'Gold', hex: '#c9a54a' }],
        attributes: [{ name: 'Frame', value: 'Stainless steel' }],
      },
    ],
  },
]
