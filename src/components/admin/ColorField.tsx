'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'

const HEX = /^#[0-9a-f]{3,8}$/i

// The native color input only accepts #rrggbb, so expand #rgb and drop alpha.
const toPickerValue = (value: string) => {
  if (!HEX.test(value)) return '#000000'
  const hex = value.slice(1)
  if (hex.length === 3 || hex.length === 4) return `#${[...hex.slice(0, 3)].map((c) => c + c).join('')}`
  return `#${hex.slice(0, 6)}`
}

// Hex text field with a clickable swatch that opens the browser color picker.
export const ColorField: TextFieldClientComponent = ({ field, path: pathFromProps, readOnly }) => {
  const { path, value = '', setValue, showError, errorMessage } = useField<string>({ potentiallyStalePath: pathFromProps })
  const valid = HEX.test(value)

  return (
    <div className="field-type text" style={{ flex: '1 1 0', minWidth: 0 }}>
      <FieldLabel label={field.label ?? field.name} path={path} required={field.required} />
      <div className="field-type__wrap">
        <FieldError path={path} showError={showError} message={errorMessage} />
        <div style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
          <label
            title="Pick a color"
            style={{
              position: 'relative',
              flex: '0 0 auto',
              width: 40,
              borderRadius: 'var(--style-radius-s)',
              border: '1px solid var(--theme-elevation-150)',
              background: valid
                ? value
                : 'repeating-conic-gradient(var(--theme-elevation-100) 0 25%, transparent 0 50%) 0 0 / 10px 10px',
              cursor: readOnly ? 'default' : 'pointer',
              overflow: 'hidden',
            }}
          >
            <input
              type="color"
              disabled={readOnly}
              value={toPickerValue(value)}
              onChange={(e) => setValue(e.target.value)}
              style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'inherit' }}
            />
          </label>
          <input
            id={`field-${path.replace(/\./g, '__')}`}
            type="text"
            name={path}
            value={value}
            disabled={readOnly}
            placeholder="#000000"
            onChange={(e) => setValue(e.target.value.trim())}
            style={{ flex: 1, minWidth: 0, fontFamily: 'var(--font-mono, monospace)' }}
          />
        </div>
        {value && !valid ? (
          <p style={{ margin: '4px 0 0', color: 'var(--theme-error-500)', fontSize: 12 }}>
            Use a hex color like #c0306a. The store falls back to its default until fixed.
          </p>
        ) : null}
        <FieldDescription path={path} description={field.admin?.description} />
      </div>
    </div>
  )
}
