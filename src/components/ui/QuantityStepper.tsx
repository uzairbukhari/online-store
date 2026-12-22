'use client'

import { Icon } from './Sheet'

type Props = {
  value: number
  max?: number
  onChange: (value: number) => void
  label: string
  size?: 'sm' | 'md'
  disabled?: boolean
}

export function QuantityStepper({ value, max = 20, onChange, label, size = 'md', disabled }: Props) {
  const button = `flex items-center justify-center rounded-control transition hover:bg-fg/5 disabled:opacity-30 disabled:hover:bg-transparent ${size === 'sm' ? 'size-10' : 'h-12 w-11'}`
  return (
    <div className="inline-flex shrink-0 items-center rounded-control border border-fg/20" role="group" aria-label={label}>
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={disabled || value <= 1} aria-label="Decrease quantity">
        <Icon name="minus" size={16} />
      </button>
      <span className="num w-7 text-center text-sm font-medium" aria-live="polite">
        {value}
      </span>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity">
        <Icon name="plus" size={16} />
      </button>
    </div>
  )
}
