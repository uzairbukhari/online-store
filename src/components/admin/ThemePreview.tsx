'use client'

import { useFormFields } from '@payloadcms/ui'
import { useEffect } from 'react'

import { FONTS, RADII } from '@/lib/theme'

const HEX = /^#[0-9a-f]{3,8}$/i
const color = (value: unknown, fallback: string) => (typeof value === 'string' && HEX.test(value) ? value : fallback)
const font = (value: unknown, fallback: string) =>
  `'${FONTS.includes(value as (typeof FONTS)[number]) ? value : fallback}', system-ui, sans-serif`

// WCAG relative luminance of a #rgb / #rrggbb color (alpha ignored).
const luminance = (hex: string) => {
  let h = hex.slice(1)
  if (h.length <= 4) h = [...h.slice(0, 3)].map((c) => c + c).join('')
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Loads every selectable font once so the preview renders them while the admin is open.
const useStoreFonts = () => {
  useEffect(() => {
    const id = 'theme-preview-fonts'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?${FONTS.map((f) => `family=${f.replace(/ /g, '+')}:wght@400;600;700`).join('&')}&display=swap`
    document.head.appendChild(link)
  }, [])
}

// Live mock of the storefront that redraws as the theme fields change.
export const ThemePreview = () => {
  useStoreFonts()
  const theme = useFormFields(([fields]) => ({
    name: fields.name?.value,
    tagline: fields.tagline?.value,
    primary: color(fields.primaryColor?.value, '#111111'),
    accent: color(fields.accentColor?.value, '#c0306a'),
    bg: color(fields.backgroundColor?.value, '#ffffff'),
    fg: color(fields.textColor?.value, '#1a1a1a'),
    heading: font(fields.headingFont?.value, 'Playfair Display'),
    body: font(fields.bodyFont?.value, 'Inter'),
    radius: RADII[(fields.radius?.value as string) ?? 'md'] ?? RADII.md,
  }))

  const checks = [
    { label: 'Text on background', ratio: contrast(theme.fg, theme.bg) },
    { label: 'Button text', ratio: contrast(theme.bg, theme.primary) },
    { label: 'Accent on background', ratio: contrast(theme.accent, theme.bg) },
  ]

  return (
    <div style={{ marginBottom: 'var(--base)' }}>
      <div style={{ fontSize: 13, marginBottom: 8, color: 'var(--theme-elevation-500)' }}>Preview</div>
      <div
        style={{
          background: theme.bg,
          color: theme.fg,
          fontFamily: theme.body,
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 20px',
            borderBottom: `1px solid ${theme.fg}22`,
          }}
        >
          <span style={{ fontFamily: theme.heading, fontSize: 20, fontWeight: 700 }}>
            {(theme.name as string) || 'Your Store'}
          </span>
          <span style={{ fontSize: 13, opacity: 0.8 }}>New In · Dresses · Sale · Cart (2)</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, padding: 24, alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px' }}>
            <span
              style={{
                display: 'inline-block',
                background: `${theme.accent}1a`,
                color: theme.accent,
                borderRadius: theme.radius,
                padding: '2px 10px',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              New collection
            </span>
            <h2 style={{ fontFamily: theme.heading, fontSize: 34, lineHeight: 1.15, margin: '12px 0 8px', color: theme.fg }}>
              {(theme.tagline as string) || 'Effortless pieces for every season'}
            </h2>
            <p style={{ margin: '0 0 16px', opacity: 0.8, fontSize: 15, lineHeight: 1.5 }}>
              Body text uses your body font. Soft fabrics, easy fits and colors made for long summer days.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span
                style={{
                  background: theme.primary,
                  color: theme.bg,
                  borderRadius: theme.radius,
                  padding: '10px 20px',
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                Shop now
              </span>
              <span
                style={{
                  border: `1px solid ${theme.fg}`,
                  borderRadius: theme.radius,
                  padding: '10px 20px',
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                Lookbook
              </span>
            </div>
          </div>

          <div style={{ flex: '0 1 180px', minWidth: 150 }}>
            <div
              style={{
                aspectRatio: '3 / 4',
                borderRadius: theme.radius === RADII.full ? 24 : theme.radius,
                background: `linear-gradient(135deg, ${theme.accent}33, ${theme.primary}33)`,
              }}
            />
            <div style={{ marginTop: 8, fontSize: 14 }}>Linen Wrap Dress</div>
            <div style={{ color: theme.accent, fontWeight: 600, fontSize: 14 }}>Rs 4,500</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 8, fontSize: 12 }}>
        {checks.map(({ label, ratio }) => (
          <span key={label} style={{ color: ratio < 4.5 ? 'var(--theme-error-500)' : 'var(--theme-elevation-500)' }}>
            {label}: {ratio.toFixed(1)}:1 {ratio < 4.5 ? '— low contrast, hard to read' : '✓'}
          </span>
        ))}
      </div>
    </div>
  )
}
