'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { NumberFieldClientComponent } from 'payload'

import { useStoreCurrency } from './hooks/useStoreCurrency'

// Number input with the store's currency code in front, so admins never wonder "in what?".
export const PriceField: NumberFieldClientComponent = ({ field, path: pathFromProps, readOnly }) => {
  const { path, value, setValue, showError, errorMessage } = useField<number | null>({
    potentiallyStalePath: pathFromProps,
  })
  const currency = useStoreCurrency()

  return (
    <div className="field-type number counter-price" style={{ flex: '1 1 0', minWidth: 0 }}>
      <FieldLabel label={field.label ?? field.name} path={path} required={field.required} />
      <div className="field-type__wrap">
        <FieldError path={path} showError={showError} message={errorMessage} />
        <div className="counter-price__control">
          {currency ? <span className="counter-price__code">{currency}</span> : null}
          <input
            id={`field-${path.replace(/\./g, '__')}`}
            type="number"
            inputMode="decimal"
            name={path}
            min={field.min ?? 0}
            step="any"
            value={value ?? ''}
            disabled={readOnly}
            onChange={(e) => setValue(e.target.value === '' ? null : Number(e.target.value))}
          />
        </div>
        <FieldDescription path={path} description={field.admin?.description} />
      </div>
    </div>
  )
}
