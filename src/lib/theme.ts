import type { CSSProperties } from 'react'

import type { Tenant } from '@/payload-types'

export const FONTS = [
  'Inter',
  'DM Sans',
  'Poppins',
  'Montserrat',
  'Manrope',
  'Outfit',
  'Sora',
  'Space Grotesk',
  'Syne',
  'Unbounded',
  'Lora',
  'Fraunces',
  'Playfair Display',
  'Bodoni Moda',
  'Cormorant Garamond',
  'Switzer',
  'Antonio',
] as const

// Fonts that Google does not carry come from Fontshare instead.
const FONTSHARE: Record<string, string> = { Switzer: 'switzer' }

// Stylesheets that load the given fonts, one per provider. Google rejects the whole request over one
// family it does not know, so each font has to go to the right place.
export const fontHrefs = (fonts: readonly string[], weights = [400, 500, 600, 700]): string[] => {
  const families = [...new Set(fonts)]
  const google = families.filter((font) => !Object.hasOwn(FONTSHARE, font))
  const fontshare = families.filter((font) => Object.hasOwn(FONTSHARE, font))
  return [
    ...(google.length
      ? [`https://fonts.googleapis.com/css2?${google.map((font) => `family=${font.replace(/ /g, '+')}:wght@${weights.join(';')}`).join('&')}&display=swap`]
      : []),
    ...(fontshare.length
      ? [`https://api.fontshare.com/v2/css?${fontshare.map((font) => `f[]=${FONTSHARE[font]}@${weights.join(',')}`).join('&')}&display=swap`]
      : []),
  ]
}

export const FONT_OPTIONS = FONTS.map((font) => ({ label: font, value: font }))

export const RADII: Record<string, string> = {
  none: '0px',
  sm: '4px',
  md: '10px',
  lg: '18px',
  full: '9999px',
}

const options = <T extends string>(entries: Record<T, string>) =>
  (Object.entries(entries) as [T, string][]).map(([value, label]) => ({ label, value }))

export const SURFACES = { solid: 'Solid', glass: 'Glass' } as const
export const HEADER_STYLES = { solid: 'Solid bar', floating: 'Floating pill', minimal: 'Minimal', overlay: 'See-through' } as const
export const BUTTON_STYLES = { solid: 'Solid', gradient: 'Gradient', outline: 'Outline' } as const
export const CARD_STYLES = { minimal: 'Minimal', lift: 'Lift', glass: 'Glass' } as const
export const MOTIONS = { none: 'None', subtle: 'Subtle', rich: 'Rich' } as const

export const SURFACE_OPTIONS = options(SURFACES)
export const HEADER_OPTIONS = options(HEADER_STYLES)
export const BUTTON_OPTIONS = options(BUTTON_STYLES)
export const CARD_OPTIONS = options(CARD_STYLES)
export const MOTION_OPTIONS = options(MOTIONS)

type Font = (typeof FONTS)[number]

export type ThemeValues = {
  primaryColor: string
  accentColor: string
  backgroundColor: string
  textColor: string
  headingFont: Font
  bodyFont: Font
  radius: 'none' | 'sm' | 'md' | 'lg' | 'full'
  surface: keyof typeof SURFACES
  headerStyle: keyof typeof HEADER_STYLES
  buttonStyle: keyof typeof BUTTON_STYLES
  cardStyle: keyof typeof CARD_STYLES
  motion: keyof typeof MOTIONS
}

export type Preset = {
  label: string
  description: string
  values: ThemeValues
  // Alternative color sets offered as one-click palettes in the Theme Studio.
  palettes: { name: string; primaryColor: string; accentColor: string; backgroundColor: string; textColor: string }[]
}

// A preset is a starting point: applying one fills every theme field, which the store can then tweak.
export const PRESETS = {
  aurora: {
    label: 'Aurora',
    description: 'Futuristic glass, glowing gradients, floating header',
    values: {
      primaryColor: '#6d28d9',
      accentColor: '#ec4899',
      backgroundColor: '#fbfaff',
      textColor: '#16132b',
      headingFont: 'Space Grotesk',
      bodyFont: 'Inter',
      radius: 'lg',
      surface: 'glass',
      headerStyle: 'floating',
      buttonStyle: 'gradient',
      cardStyle: 'glass',
      motion: 'rich',
    },
    palettes: [
      { name: 'Ultraviolet', primaryColor: '#6d28d9', accentColor: '#ec4899', backgroundColor: '#fbfaff', textColor: '#16132b' },
      { name: 'Maroon glow', primaryColor: '#7a1631', accentColor: '#e0679a', backgroundColor: '#fff8f9', textColor: '#2a0f17' },
      { name: 'Cyber teal', primaryColor: '#0f766e', accentColor: '#6366f1', backgroundColor: '#f6fefd', textColor: '#0b1f1d' },
      { name: 'Sunset', primaryColor: '#c2410c', accentColor: '#db2777', backgroundColor: '#fffaf5', textColor: '#28150b' },
    ],
  },
  noir: {
    label: 'Noir',
    description: 'Dark luxe, metallic accents, cinematic',
    values: {
      primaryColor: '#d4b483',
      accentColor: '#e6c48f',
      backgroundColor: '#0d0c0f',
      textColor: '#f3efe8',
      headingFont: 'Fraunces',
      bodyFont: 'Manrope',
      radius: 'sm',
      surface: 'glass',
      headerStyle: 'solid',
      buttonStyle: 'solid',
      cardStyle: 'lift',
      motion: 'subtle',
    },
    palettes: [
      { name: 'Champagne', primaryColor: '#d4b483', accentColor: '#e6c48f', backgroundColor: '#0d0c0f', textColor: '#f3efe8' },
      { name: 'Oxblood', primaryColor: '#c0475f', accentColor: '#e8a0ae', backgroundColor: '#120a0c', textColor: '#f6ecee' },
      { name: 'Emerald', primaryColor: '#34d399', accentColor: '#a7f3d0', backgroundColor: '#07110e', textColor: '#ecfdf5' },
      { name: 'Silver', primaryColor: '#e5e7eb', accentColor: '#a5b4fc', backgroundColor: '#0b0c10', textColor: '#f4f4f5' },
    ],
  },
  studio: {
    label: 'Studio',
    description: 'Pure black, full-screen photo, big capitals, moving gallery',
    values: {
      primaryColor: '#ffffff',
      accentColor: '#ffffff',
      backgroundColor: '#000000',
      textColor: '#ffffff',
      headingFont: 'Switzer',
      bodyFont: 'Switzer',
      radius: 'sm',
      surface: 'solid',
      headerStyle: 'overlay',
      buttonStyle: 'solid',
      cardStyle: 'minimal',
      motion: 'rich',
    },
    palettes: [
      { name: 'Black', primaryColor: '#ffffff', accentColor: '#ffffff', backgroundColor: '#000000', textColor: '#ffffff' },
      { name: 'Black and gold', primaryColor: '#e3bf7a', accentColor: '#e3bf7a', backgroundColor: '#000000', textColor: '#ffffff' },
      { name: 'Ivory', primaryColor: '#111111', accentColor: '#111111', backgroundColor: '#f4f1ea', textColor: '#111111' },
    ],
  },
  cinema: {
    label: 'Cinema',
    description: 'Film studio feel: full-screen pieces that stack as you scroll, tall narrow capitals',
    values: {
      primaryColor: '#ffffff',
      accentColor: '#ffffff',
      backgroundColor: '#0a0a0a',
      textColor: '#ffffff',
      headingFont: 'Antonio',
      bodyFont: 'Inter',
      radius: 'none',
      surface: 'solid',
      headerStyle: 'minimal',
      buttonStyle: 'solid',
      cardStyle: 'minimal',
      motion: 'rich',
    },
    palettes: [
      { name: 'Black', primaryColor: '#ffffff', accentColor: '#ffffff', backgroundColor: '#0a0a0a', textColor: '#ffffff' },
      { name: 'Amber', primaryColor: '#f2b155', accentColor: '#f2b155', backgroundColor: '#0f0b07', textColor: '#fbf3e6' },
      { name: 'Midnight', primaryColor: '#ffffff', accentColor: '#9db8dd', backgroundColor: '#090d15', textColor: '#f3f6fb' },
      { name: 'Daylight', primaryColor: '#111111', accentColor: '#111111', backgroundColor: '#f6f4ef', textColor: '#111111' },
    ],
  },
  editorial: {
    label: 'Editorial',
    description: 'Bold oversized type, hairlines, high contrast',
    values: {
      primaryColor: '#111111',
      accentColor: '#ff4d1f',
      backgroundColor: '#f5f3ee',
      textColor: '#111111',
      headingFont: 'Syne',
      bodyFont: 'DM Sans',
      radius: 'none',
      surface: 'solid',
      headerStyle: 'minimal',
      buttonStyle: 'solid',
      cardStyle: 'minimal',
      motion: 'subtle',
    },
    palettes: [
      { name: 'Paper', primaryColor: '#111111', accentColor: '#ff4d1f', backgroundColor: '#f5f3ee', textColor: '#111111' },
      { name: 'Ink blue', primaryColor: '#1e3a8a', accentColor: '#f59e0b', backgroundColor: '#f8f7f2', textColor: '#0f172a' },
      { name: 'Olive', primaryColor: '#3f4a1f', accentColor: '#b45309', backgroundColor: '#f4f1e6', textColor: '#1c1f12' },
    ],
  },
  classic: {
    label: 'Classic',
    description: 'Clean boutique look with soft accents',
    values: {
      primaryColor: '#111111',
      accentColor: '#c0306a',
      backgroundColor: '#ffffff',
      textColor: '#1a1a1a',
      headingFont: 'Playfair Display',
      bodyFont: 'Inter',
      radius: 'md',
      surface: 'solid',
      headerStyle: 'solid',
      buttonStyle: 'solid',
      cardStyle: 'minimal',
      motion: 'subtle',
    },
    palettes: [
      { name: 'Rose', primaryColor: '#111111', accentColor: '#c0306a', backgroundColor: '#ffffff', textColor: '#1a1a1a' },
      { name: 'Sage', primaryColor: '#1f3d2b', accentColor: '#6b8f71', backgroundColor: '#fbfbf8', textColor: '#1a1f1b' },
      { name: 'Sand', primaryColor: '#3b2f2a', accentColor: '#b0785a', backgroundColor: '#fdfaf6', textColor: '#2a211d' },
    ],
  },
} satisfies Record<string, Preset>

export type PresetName = keyof typeof PRESETS

// What a new store starts with. Stores saved before presets existed still count as classic, see presetOf.
export const DEFAULT_PRESET: PresetName = 'studio'

export const PRESET_OPTIONS = (Object.entries(PRESETS) as [PresetName, Preset][]).map(([value, preset]) => ({
  label: preset.label,
  value,
}))

const HEX = /^#[0-9a-f]{3,8}$/i
export const isHex = (value: unknown): value is string => typeof value === 'string' && HEX.test(value)

const pick = <T extends string>(value: unknown, allowed: Record<T, unknown>, fallback: T): T =>
  typeof value === 'string' && Object.hasOwn(allowed, value) ? (value as T) : fallback

const fontStack = (font: unknown, fallback: string) =>
  `'${FONTS.includes(font as Font) ? font : fallback}', system-ui, sans-serif`

// The theme fields as stored on a tenant (or as live form values in the admin).
export type ThemeInput = Partial<Record<keyof ThemeValues | 'preset', unknown>>

// Holds the preset picked in Live Preview until the store is saved.
export const PREVIEW_PRESET_COOKIE = 'preview-preset'

// Looks with their own header, footer and sections rather than a restyle of the shared ones.
export const hasOwnLayout = (preset: PresetName) => preset === 'studio' || preset === 'cinema'

export const presetOf = (theme: ThemeInput): PresetName => pick(theme.preset, PRESETS, 'classic')

// Fills missing or invalid values from the store's preset.
export const resolveTheme = (theme: ThemeInput): ThemeValues & { preset: PresetName } => {
  const preset = presetOf(theme)
  const base = PRESETS[preset].values
  const color = (key: 'primaryColor' | 'accentColor' | 'backgroundColor' | 'textColor') =>
    isHex(theme[key]) ? theme[key] : base[key]
  return {
    preset,
    primaryColor: color('primaryColor'),
    accentColor: color('accentColor'),
    backgroundColor: color('backgroundColor'),
    textColor: color('textColor'),
    headingFont: FONTS.includes(theme.headingFont as Font) ? (theme.headingFont as Font) : base.headingFont,
    bodyFont: FONTS.includes(theme.bodyFont as Font) ? (theme.bodyFont as Font) : base.bodyFont,
    radius: pick(theme.radius, RADII as Record<ThemeValues['radius'], string>, base.radius),
    surface: pick(theme.surface, SURFACES, base.surface),
    headerStyle: pick(theme.headerStyle, HEADER_STYLES, base.headerStyle),
    buttonStyle: pick(theme.buttonStyle, BUTTON_STYLES, base.buttonStyle),
    cardStyle: pick(theme.cardStyle, CARD_STYLES, base.cardStyle),
    motion: pick(theme.motion, MOTIONS, base.motion),
  }
}

// #rgb / #rrggbb -> [r, g, b], alpha ignored.
const channels = (hex: string) => {
  let h = hex.slice(1)
  if (h.length <= 4) h = [...h.slice(0, 3)].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

// WCAG relative luminance.
export const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Text color that reads best on top of a fill (button labels, badges).
export const onColor = (fill: string) => (luminance(fill) > 0.4 ? '#111111' : '#ffffff')

export const mixHex = (a: string, b: string, amount: number) => {
  const [from, to] = [channels(a), channels(b)]
  return `#${from.map((c, i) => Math.round(c + (to[i] - c) * amount).toString(16).padStart(2, '0')).join('')}`
}

// The accent as a text color: nudged toward the store's text color until it reads at 4.5:1,
// so a pale accent still works for prices and links.
export const readableAccent = (accent: string, background: string, text: string) => {
  for (let amount = 0; amount < 1; amount += 0.1) {
    const color = mixHex(accent, text, amount)
    if (contrast(color, background) >= 4.5) return color
  }
  return text
}

// Theme fields -> CSS custom properties consumed by styles.css.
export const themeStyle = (theme: ThemeInput): CSSProperties => {
  const t = resolveTheme(theme)
  return {
    '--store-primary': t.primaryColor,
    '--store-accent': t.accentColor,
    '--store-bg': t.backgroundColor,
    '--store-fg': t.textColor,
    '--store-on-primary': onColor(t.primaryColor),
    '--store-on-accent': onColor(t.accentColor),
    '--store-accent-ink': readableAccent(t.accentColor, t.backgroundColor, t.textColor),
    '--store-on-gradient': onColor(mixHex(t.primaryColor, t.accentColor, 0.5)),
    '--store-radius': RADII[t.radius],
    '--store-font-heading': fontStack(t.headingFont, 'Playfair Display'),
    '--store-font-body': fontStack(t.bodyFont, 'Inter'),
    colorScheme: luminance(t.backgroundColor) < 0.2 ? 'dark' : 'light',
  } as CSSProperties
}

// Style switches read by styles.css as [data-*] selectors on <body>.
export const themeAttrs = (theme: ThemeInput) => {
  const t = resolveTheme(theme)
  return {
    'data-preset': t.preset,
    'data-surface': t.surface,
    'data-header': t.headerStyle,
    'data-buttons': t.buttonStyle,
    'data-cards': t.cardStyle,
    'data-motion': t.motion,
    'data-scheme': luminance(t.backgroundColor) < 0.2 ? 'dark' : 'light',
  }
}

export const themeFontHrefs = (theme: ThemeInput | Tenant): string[] => {
  const t = resolveTheme(theme as ThemeInput)
  return fontHrefs([t.headingFont, t.bodyFont])
}
