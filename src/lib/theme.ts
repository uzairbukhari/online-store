import type { CSSProperties } from 'react'

import type { Tenant } from '@/payload-types'

export const FONTS = [
  'Inter',
  'DM Sans',
  'Poppins',
  'Montserrat',
  'Lora',
  'Playfair Display',
  'Cormorant Garamond',
] as const

export const FONT_OPTIONS = FONTS.map((font) => ({ label: font, value: font }))

export const RADII: Record<string, string> = {
  none: '0px',
  sm: '4px',
  md: '10px',
  lg: '18px',
  full: '9999px',
}

const isHex = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value)

const fontStack = (font: string | null | undefined, fallback: string) =>
  `'${FONTS.includes(font as (typeof FONTS)[number]) ? font : fallback}', system-ui, sans-serif`

// Tenant theme fields -> CSS custom properties consumed by styles.css.
export const themeStyle = (tenant: Tenant): CSSProperties =>
  ({
    '--store-primary': isHex(tenant.primaryColor) ? tenant.primaryColor : '#111111',
    '--store-accent': isHex(tenant.accentColor) ? tenant.accentColor : '#c0306a',
    '--store-bg': isHex(tenant.backgroundColor) ? tenant.backgroundColor : '#ffffff',
    '--store-fg': isHex(tenant.textColor) ? tenant.textColor : '#1a1a1a',
    '--store-radius': RADII[tenant.radius ?? 'md'] ?? RADII.md,
    '--store-font-heading': fontStack(tenant.headingFont, 'Playfair Display'),
    '--store-font-body': fontStack(tenant.bodyFont, 'Inter'),
  }) as CSSProperties

export const googleFontsHref = (tenant: Tenant): string => {
  const families = [...new Set([tenant.headingFont || 'Playfair Display', tenant.bodyFont || 'Inter'])]
  const query = families
    .map((family) => `family=${family.replace(/ /g, '+')}:wght@400;500;600;700`)
    .join('&')
  return `https://fonts.googleapis.com/css2?${query}&display=swap`
}
