'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { SelectFieldClientComponent } from 'payload'

import { FONTS } from '@/lib/theme'
import { useStoreFonts } from './ThemeStudio'

// Font select drawn as specimen cards, each in its own typeface.
export const FontField: SelectFieldClientComponent = ({ field, path: pathFromProps, readOnly }) => {
  useStoreFonts()
  const { path, value, setValue, showError, errorMessage } = useField<string>({ potentiallyStalePath: pathFromProps })

  return (
    <div className="field-type" style={{ flex: '1 1 0', minWidth: 0, marginBottom: 'var(--base)' }}>
      <FieldLabel label={field.label ?? field.name} path={path} required={field.required} />
      <FieldError path={path} showError={showError} message={errorMessage} />
      <div
        role="radiogroup"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: 6,
          maxHeight: 236,
          overflowY: 'auto',
          padding: 2,
        }}
      >
        {FONTS.map((font) => {
          const active = value === font
          return (
            <button
              key={font}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={readOnly}
              onClick={() => setValue(font)}
              style={{
                textAlign: 'left',
                padding: '8px 10px',
                cursor: readOnly ? 'default' : 'pointer',
                borderRadius: 8,
                color: 'var(--theme-text)',
                background: active ? 'var(--theme-elevation-50)' : 'var(--theme-elevation-0)',
                border: active ? '2px solid var(--theme-success-500)' : '1px solid var(--theme-elevation-150)',
              }}
            >
              <span style={{ display: 'block', fontFamily: `'${font}', system-ui`, fontSize: 22, lineHeight: 1.1 }}>Aa Bb</span>
              <span style={{ display: 'block', fontSize: 11, color: 'var(--theme-elevation-500)', marginTop: 2 }}>{font}</span>
            </button>
          )
        })}
      </div>
      <FieldDescription path={path} description={field.admin?.description} />
    </div>
  )
}
