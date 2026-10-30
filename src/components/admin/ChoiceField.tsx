'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { SelectFieldClientComponent } from 'payload'

import { RADII } from '@/lib/theme'

// Small drawing of what each option looks like, so admins pick visually instead of from a dropdown.
const glyph = (field: string, value: string) => {
  const box = { width: 28, height: 18, border: '1.5px solid currentColor' } as const
  switch (field) {
    case 'radius':
      return <span style={{ ...box, width: 22, height: 22, borderRadius: value === 'full' ? 999 : RADII[value] }} />
    case 'surface':
      return (
        <span
          style={{
            ...box,
            borderRadius: 4,
            background: value === 'glass' ? 'linear-gradient(135deg, #a78bfa66, #f472b666)' : 'currentColor',
            opacity: value === 'glass' ? 1 : 0.25,
          }}
        />
      )
    case 'headerStyle':
      return (
        <span style={{ ...box, border: 'none', display: 'flex', alignItems: 'flex-start', paddingTop: 2 }}>
          <span
            style={{
              width: '100%',
              height: 6,
              margin: value === 'floating' ? '0 3px' : 0,
              borderRadius: value === 'floating' ? 999 : 0,
              background: value === 'minimal' ? 'transparent' : 'currentColor',
              borderBottom: value === 'minimal' ? '1.5px solid currentColor' : undefined,
              opacity: value === 'minimal' ? 1 : 0.5,
            }}
          />
        </span>
      )
    case 'buttonStyle':
      return (
        <span
          style={{
            ...box,
            height: 12,
            borderRadius: 999,
            border: value === 'outline' ? box.border : 'none',
            background:
              value === 'gradient' ? 'linear-gradient(90deg, #7c3aed, #ec4899)' : value === 'solid' ? 'currentColor' : 'transparent',
          }}
        />
      )
    case 'cardStyle':
      return (
        <span
          style={{
            ...box,
            width: 18,
            height: 22,
            borderRadius: 3,
            border: value === 'minimal' ? '1.5px dashed currentColor' : box.border,
            boxShadow: value === 'lift' ? '0 6px 10px -4px currentColor' : undefined,
            background: value === 'glass' ? 'linear-gradient(135deg, #a78bfa55, #f472b655)' : undefined,
          }}
        />
      )
    case 'motion':
      return (
        <svg width="34" height="14" viewBox="0 0 34 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          {value === 'none' ? (
            <path d="M2 7h30" />
          ) : value === 'subtle' ? (
            <path d="M2 7c5-4 8-4 13 0s8 4 13 0" />
          ) : (
            <path d="M2 7c2.5-6 5-6 7.5 0s5 6 7.5 0 5-6 7.5 0 5 6 7.5 0" />
          )}
        </svg>
      )
    default:
      return null
  }
}

// Select field drawn as a row of visual options.
export const ChoiceField: SelectFieldClientComponent = ({ field, path: pathFromProps, readOnly }) => {
  const { path, value, setValue, showError, errorMessage } = useField<string>({ potentiallyStalePath: pathFromProps })
  const options = (field.options ?? []).map((option) =>
    typeof option === 'string' ? { label: option, value: option } : option,
  )

  return (
    <div className="field-type" style={{ marginBottom: 'var(--base)' }}>
      <FieldLabel label={field.label ?? field.name} path={path} required={field.required} />
      <FieldError path={path} showError={showError} message={errorMessage} />
      <div role="radiogroup" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {options.map((option) => {
          const active = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={readOnly}
              onClick={() => setValue(option.value)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                minWidth: 84,
                minHeight: 64,
                padding: '8px 12px',
                cursor: readOnly ? 'default' : 'pointer',
                borderRadius: 8,
                fontSize: 12,
                color: active ? 'var(--theme-text)' : 'var(--theme-elevation-600)',
                background: active ? 'var(--theme-elevation-50)' : 'var(--theme-elevation-0)',
                border: active ? '2px solid var(--theme-success-500)' : '1px solid var(--theme-elevation-150)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 24 }}>
                {glyph(field.name, option.value)}
              </span>
              {typeof option.label === 'string' ? option.label : option.value}
            </button>
          )
        })}
      </div>
      <FieldDescription path={path} description={field.admin?.description} />
    </div>
  )
}
