'use client'

import { useForm, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'

const PRESETS = [
  { label: 'XS to XL', values: ['XS', 'S', 'M', 'L', 'XL'] },
  { label: 'S to XXL', values: ['S', 'M', 'L', 'XL', 'XXL'] },
  { label: 'UK 8 to 16', values: ['UK 8', 'UK 10', 'UK 12', 'UK 14', 'UK 16'] },
  { label: 'EU 36 to 41', values: ['EU 36', 'EU 37', 'EU 38', 'EU 39', 'EU 40', 'EU 41'] },
  { label: 'EU 40 to 45', values: ['EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44', 'EU 45'] },
]

// Fills the size list in one click. Sizes that are already there are kept.
export const SizePresets: UIFieldClientComponent = () => {
  const { addFieldRow, getDataByPath } = useForm()
  // Re-render as rows are added or removed.
  useFormFields(([fields]) => (fields.sizes as { rows?: unknown[] } | undefined)?.rows?.length)

  const add = (values: string[]) => {
    const present = ((getDataByPath('sizes') as { value?: string }[] | undefined) ?? []).map((row) => row.value)
    values
      .filter((value) => !present.includes(value))
      .forEach((value, index) =>
        addFieldRow({
          path: 'sizes',
          schemaPath: 'products.sizes',
          rowIndex: present.length + index,
          subFieldState: { value: { initialValue: value, valid: true, value } },
        }),
      )
  }

  return (
    <div className="counter-presets" role="group" aria-label="Add a set of sizes">
      <span>Add a set:</span>
      {PRESETS.map((preset) => (
        <button key={preset.label} type="button" className="counter-btn counter-btn--small" onClick={() => add(preset.values)}>
          {preset.label}
        </button>
      ))}
    </div>
  )
}
