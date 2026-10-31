'use client'

import type { KeyboardEvent } from 'react'

// Keyboard behaviour of a native radio group for button-based pickers:
// one tab stop (the checked option), arrow keys move and select.
export const useRadioKeys = (values: string[], value: string | null | undefined, select: (next: string) => void) => {
  const current = Math.max(values.indexOf(value ?? ''), 0)

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    const jump = event.key === 'Home' ? 0 : event.key === 'End' ? values.length - 1 : null
    if (step === undefined && jump === null) return
    event.preventDefault()
    const next = jump ?? (current + step! + values.length) % values.length
    select(values[next])
    const buttons = event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')
    buttons[next]?.focus()
  }

  return { onKeyDown, tabIndexFor: (index: number) => (index === current ? 0 : -1) }
}
