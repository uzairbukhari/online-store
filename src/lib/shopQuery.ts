import type { ProductFilters } from './store'

// Everything the shop page can be asked for lives in the address, so a filtered view can be
// shared, bookmarked and restored with the back button.
export const SORTS = {
  new: { label: 'Newest', value: '-createdAt' },
  'price-asc': { label: 'Price, low to high', value: 'price' },
  'price-desc': { label: 'Price, high to low', value: '-price' },
} as const

export type SortKey = keyof typeof SORTS
export type ShopParams = Record<string, string | string[] | undefined>

const MAX_OPTIONS = 20

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
const many = (value: string | string[] | undefined) =>
  [value ?? []].flat().map((item) => item.trim().slice(0, 60)).filter(Boolean).slice(0, MAX_OPTIONS)
const amount = (value: string | string[] | undefined) => {
  const text = one(value)
  const number = Number(text)
  return text && Number.isFinite(number) && number >= 0 ? number : undefined
}

export const parseShopParams = (params: ShopParams) => {
  const sort = one(params.sort)
  const filters: ProductFilters = {
    inStock: one(params.stock) === 'in',
    onSale: one(params.sale) === '1',
    sizes: many(params.size),
    colors: many(params.color),
    minPrice: amount(params.min),
    maxPrice: amount(params.max),
  }
  return {
    category: one(params.category)?.trim(),
    search: one(params.q)?.trim().slice(0, 100) || undefined,
    sort: (sort && Object.hasOwn(SORTS, sort) ? sort : 'new') as SortKey,
    page: Math.max(1, Math.floor(Number(one(params.page))) || 1),
    filters,
  }
}

export const countFilters = (filters: ProductFilters) =>
  Number(Boolean(filters.inStock)) +
  Number(Boolean(filters.onSale)) +
  (filters.sizes?.length ?? 0) +
  (filters.colors?.length ?? 0) +
  Number(filters.minPrice !== undefined || filters.maxPrice !== undefined)
