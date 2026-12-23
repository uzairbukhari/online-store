'use client'

import { useForm, useFormFields } from '@payloadcms/ui'
import { useEffect } from 'react'

import {
  contrast,
  FONTS,
  PRESETS,
  RADII,
  resolveTheme,
  type Preset,
  type PresetName,
  type ThemeInput,
  type ThemeValues,
} from '@/lib/theme'

// Loads every selectable font once so previews render in the real typefaces.
export const useStoreFonts = () => {
  useEffect(() => {
    const id = 'theme-studio-fonts'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?${FONTS.map((f) => `family=${f.replace(/ /g, '+')}:wght@400;600;700`).join('&')}&display=swap`
    document.head.appendChild(link)
  }, [])
}

const THEME_KEYS = [
  'preset',
  'primaryColor',
  'accentColor',
  'backgroundColor',
  'textColor',
  'headingFont',
  'bodyFont',
  'radius',
  'surface',
  'headerStyle',
  'buttonStyle',
  'cardStyle',
  'motion',
] as const

const fontFamily = (font: string) => `'${font}', system-ui, sans-serif`

// Miniature storefront drawn with a set of theme values.
export function Thumbnail({ values, name, headline }: { values: ThemeValues; name: string; headline?: string }) {
  const radius = values.radius === 'full' ? '999px' : RADII[values.radius]
  const button =
    values.buttonStyle === 'gradient'
      ? { background: `linear-gradient(120deg, ${values.primaryColor}, ${values.accentColor})`, color: '#fff' }
      : values.buttonStyle === 'outline'
        ? { border: `1px solid ${values.textColor}`, color: values.textColor }
        : { background: values.primaryColor, color: values.backgroundColor }
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        height: 132,
        background: values.backgroundColor,
        color: values.textColor,
        fontFamily: fontFamily(values.bodyFont),
      }}
    >
      {values.surface === 'glass' && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(60% 70% at 90% 0%, ${values.accentColor}55, transparent 70%), radial-gradient(60% 70% at 0% 100%, ${values.primaryColor}44, transparent 70%)`,
          }}
        />
      )}
      <div
        style={{
          position: 'relative',
          margin: values.headerStyle === 'floating' ? '8px 10px 0' : 0,
          padding: '6px 10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 9,
          borderRadius: values.headerStyle === 'floating' ? 999 : 0,
          background: values.surface === 'glass' ? `${values.backgroundColor}aa` : 'transparent',
          borderStyle: 'solid',
          borderWidth: values.headerStyle === 'floating' ? 1 : '0 0 1px',
          borderColor: `${values.textColor}${values.headerStyle === 'minimal' ? '' : values.headerStyle === 'floating' ? '18' : '22'}`,
          whiteSpace: 'nowrap',
          gap: 8,
        }}
      >
        <strong style={{ fontFamily: fontFamily(values.headingFont), fontSize: 11, flexShrink: 0 }}>{name}</strong>
        <span style={{ opacity: 0.6, overflow: 'hidden', textOverflow: 'ellipsis' }}>Shop · New · Sale</span>
      </div>
      <div style={{ position: 'relative', padding: '12px 12px 0' }}>
        <div style={{ fontFamily: fontFamily(values.headingFont), fontSize: 20, lineHeight: 1, fontWeight: 600, letterSpacing: '-0.02em' }}>
          {headline ?? (
            <>
              New <span style={{ color: values.accentColor }}>season</span>
            </>
          )}
        </div>
        <span style={{ display: 'inline-block', marginTop: 10, padding: '5px 12px', fontSize: 9, fontWeight: 600, borderRadius: radius, ...button }}>
          Shop now
        </span>
      </div>
    </div>
  )
}

// Top of the Design tab: one-click presets and palettes, plus readability checks.
// Every click writes into the regular fields below, so they stay the single source of truth.
export const ThemeStudio = () => {
  useStoreFonts()
  const { dispatchFields, setModified } = useForm()
  const current = useFormFields(([fields]) => {
    const theme: ThemeInput = {}
    for (const key of THEME_KEYS) theme[key] = fields[key]?.value
    return { theme, name: (fields.name?.value as string) || 'Your Store' }
  })
  const theme = resolveTheme(current.theme)

  const apply = (values: Partial<ThemeValues> & { preset?: PresetName }) => {
    for (const [path, value] of Object.entries(values)) dispatchFields({ type: 'UPDATE', path, value })
    setModified(true)
  }

  const checks = [
    { label: 'Text on background', ratio: contrast(theme.textColor, theme.backgroundColor) },
    { label: 'Accent on background', ratio: contrast(theme.accentColor, theme.backgroundColor) },
  ]

  return (
    <div style={{ marginBottom: 'calc(var(--base) * 1.5)' }}>
      <h3 style={{ margin: '0 0 4px' }}>Style preset</h3>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--theme-elevation-500)' }}>
        Pick a starting look, then fine-tune colors, fonts and shapes below. Turn on Live Preview to see the real store.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
        {(Object.entries(PRESETS) as [PresetName, Preset][]).map(([key, preset]) => {
          const active = theme.preset === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => apply({ preset: key, ...preset.values })}
              aria-pressed={active}
              style={{
                padding: 0,
                textAlign: 'left',
                cursor: 'pointer',
                overflow: 'hidden',
                borderRadius: 10,
                background: 'var(--counter-card)',
                border: active ? '1px solid var(--counter-ink)' : '1px solid var(--theme-elevation-150)',
                boxShadow: active ? 'inset 0 0 0 1px var(--counter-ink)' : 'none',
                transition: 'transform .15s, box-shadow .15s',
              }}
            >
              <Thumbnail values={preset.values} name={current.name} />
              <div style={{ padding: '10px 12px' }}>
                <div style={{ fontWeight: 600, display: 'flex', justifyContent: 'space-between' }}>
                  {preset.label}
                  {active && <span style={{ fontSize: 12, fontWeight: 500 }}>In use</span>}
                </div>
                <div style={{ fontSize: 12, color: 'var(--theme-elevation-500)' }}>{preset.description}</div>
              </div>
            </button>
          )
        })}
      </div>

      <h4 style={{ margin: '20px 0 8px' }}>Palettes for {PRESETS[theme.preset].label}</h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {PRESETS[theme.preset].palettes.map(({ name, ...colors }) => {
          const active =
            colors.primaryColor === theme.primaryColor &&
            colors.accentColor === theme.accentColor &&
            colors.backgroundColor === theme.backgroundColor
          return (
            <button
              key={name}
              type="button"
              onClick={() => apply(colors)}
              aria-pressed={active}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px 6px 6px',
                cursor: 'pointer',
                borderRadius: 8,
                background: 'var(--counter-card)',
                color: 'var(--theme-text)',
                border: active ? '1px solid var(--counter-ink)' : '1px solid var(--theme-elevation-150)',
              }}
            >
              <span style={{ display: 'flex' }}>
                {[colors.backgroundColor, colors.primaryColor, colors.accentColor, colors.textColor].map((c, i) => (
                  <span
                    key={i}
                    style={{
                      width: 20,
                      height: 20,
                      marginLeft: i ? -6 : 0,
                      borderRadius: '50%',
                      background: c,
                      border: '2px solid var(--theme-elevation-0)',
                    }}
                  />
                ))}
              </span>
              <span style={{ fontSize: 13 }}>{name}</span>
            </button>
          )
        })}
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 12, fontSize: 12 }}>
        {checks.map(({ label, ratio }) => (
          <span key={label} style={{ color: ratio < 4.5 ? 'var(--theme-error-500)' : 'var(--theme-elevation-500)' }}>
            {label}: {ratio.toFixed(1)}:1 {ratio < 4.5 ? 'is hard to read. Pick a stronger contrast.' : 'reads well'}
          </span>
        ))}
      </div>
    </div>
  )
}
