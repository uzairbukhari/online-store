import { slugify } from '@/hooks/slugify'
import { DEFAULT_PRESET, hasOwnLayout, PRESETS, type PresetName } from './theme'

// Where a store sells decides its currency, number format and phone code, so one choice fills them all.
export const COUNTRIES = {
  AE: { name: 'United Arab Emirates', currency: 'AED', locale: 'en-AE' },
  PK: { name: 'Pakistan', currency: 'PKR', locale: 'en-PK' },
  SA: { name: 'Saudi Arabia', currency: 'SAR', locale: 'en-SA' },
  QA: { name: 'Qatar', currency: 'QAR', locale: 'en-QA' },
  KW: { name: 'Kuwait', currency: 'KWD', locale: 'en-KW' },
  BH: { name: 'Bahrain', currency: 'BHD', locale: 'en-BH' },
  OM: { name: 'Oman', currency: 'OMR', locale: 'en-OM' },
  IN: { name: 'India', currency: 'INR', locale: 'en-IN' },
  GB: { name: 'United Kingdom', currency: 'GBP', locale: 'en-GB' },
  US: { name: 'United States', currency: 'USD', locale: 'en-US' },
} as const

export type CountryCode = keyof typeof COUNTRIES

export type NewStoreInput = {
  name: string
  slug: string
  tagline: string
  country: CountryCode
  preset: PresetName
  // Index into the preset's palettes; null keeps the preset's own colors.
  palette: number | null
  categories: string[]
  shippingFee: number
  freeShippingThreshold: number | null
}

export type NewStoreErrors = Partial<Record<keyof NewStoreInput, string>>

const MAX_CATEGORIES = 12
const amount = (value: unknown) => (value === '' || value === null || value === undefined ? null : Number(value))

// Shared by the form and the server, so both reject the same things with the same words.
export const parseNewStore = (raw: Record<string, unknown>): { input: NewStoreInput; errors: NewStoreErrors } => {
  const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
  const preset = (typeof raw.preset === 'string' && Object.hasOwn(PRESETS, raw.preset) ? raw.preset : DEFAULT_PRESET) as PresetName
  const palettes = PRESETS[preset].palettes.length
  const palette = Number.isInteger(raw.palette) && Number(raw.palette) >= 0 && Number(raw.palette) < palettes ? Number(raw.palette) : null
  const name = text(raw.name, 80)
  const input: NewStoreInput = {
    name,
    slug: slugify(text(raw.slug, 60) || name),
    tagline: text(raw.tagline, 140),
    country: (typeof raw.country === 'string' && Object.hasOwn(COUNTRIES, raw.country) ? raw.country : 'AE') as CountryCode,
    preset,
    palette,
    categories: [
      ...new Map(
        (Array.isArray(raw.categories) ? raw.categories : [])
          .map((title) => text(title, 60))
          .filter((title) => slugify(title))
          .map((title) => [slugify(title), title]),
      ).values(),
    ].slice(0, MAX_CATEGORIES),
    shippingFee: amount(raw.shippingFee) ?? 0,
    freeShippingThreshold: amount(raw.freeShippingThreshold),
  }

  const errors: NewStoreErrors = {}
  if (!input.name) errors.name = 'Give the store a name'
  if (!input.slug) errors.slug = 'Use letters or numbers'
  if (!(input.shippingFee >= 0)) errors.shippingFee = 'Enter 0 or more'
  if (input.freeShippingThreshold !== null && !(input.freeShippingThreshold > 0)) errors.freeShippingThreshold = 'Enter an amount, or leave it empty'
  return { input, errors }
}

// Everything the new store starts with. Each part is an ordinary document that can be edited afterwards.
export const newStoreData = (input: NewStoreInput) => {
  const { currency, locale } = COUNTRIES[input.country]
  const preset = PRESETS[input.preset]
  const palette = input.palette === null ? null : preset.palettes[input.palette]
  const ownLayout = hasOwnLayout(input.preset)
  const colors = palette
    ? { primaryColor: palette.primaryColor, accentColor: palette.accentColor, backgroundColor: palette.backgroundColor, textColor: palette.textColor }
    : {}
  return {
    tenant: {
      name: input.name,
      slug: input.slug,
      tagline: input.tagline || undefined,
      preset: input.preset,
      ...preset.values,
      ...colors,
      currency,
      locale,
      codEnabled: true,
      codFee: 0,
      shippingFee: input.shippingFee,
      freeShippingThreshold: input.freeShippingThreshold ?? undefined,
    },
    homeLayout: [
      {
        blockType: 'hero' as const,
        heading: input.tagline || `Welcome to ${input.name}`,
        ctaLabel: 'Shop now',
        ctaHref: '/products',
        align: 'left' as const,
      },
      ...(input.categories.length ? [{ blockType: 'categoryList' as const, heading: 'Shop by category', layout: ownLayout ? ('list' as const) : ('tiles' as const) }] : []),
      { blockType: 'productGrid' as const, heading: 'New in', layout: ownLayout ? ('carousel' as const) : ('grid' as const), featuredOnly: false, limit: 8, columns: '4' as const },
    ],
  }
}
