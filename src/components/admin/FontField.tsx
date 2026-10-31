'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { SelectFieldClientComponent } from 'payload'

import { FONTS } from '@/lib/theme'
import { useRadioKeys } from './hooks/useRadioKeys'
import { useStoreFonts } from './ThemeStudio'

// Font select drawn as specimen cards, each in its own typeface.
export const FontField: SelectFieldClientComponent = ({ field, path: pathFromProps, readOnly }) => {
  useStoreFonts()
  const { path, value, setValue, showError, errorMessage } = useField<string>({ potentiallyStalePath: pathFromProps })
  const { onKeyDown, tabIndexFor } = useRadioKeys([...FONTS], value, (font) => !readOnly && setValue(font))

  return (
    <div className="field-type" style={{ flex: '1 1 0', minWidth: 0, marginBottom: 'var(--base)' }}>
      <FieldLabel label={field.label ?? field.name} path={path} required={field.required} />
      <FieldError path={path} showError={showError} message={errorMessage} />
      <div
        role="radiogroup"
        aria-label={typeof field.label === 'string' ? field.label : field.name}
        onKeyDown={onKeyDown}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: 6,
          maxHeight: 236,
          overflowY: 'auto',
          padding: 2,
        }}
      >
        {FONTS.map((font, index) => {
          const active = value === font
          return (
            <button
              key={font}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={tabIndexFor(index)}
              disabled={readOnly}
              onClick={() => setValue(font)}
              className="counter-choice"
              style={{ alignItems: 'flex-start', minHeight: 0, padding: '8px 10px', color: 'var(--theme-text)' }}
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
