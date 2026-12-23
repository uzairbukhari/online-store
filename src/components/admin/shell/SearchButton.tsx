'use client'

import { Icon } from '../ui/Icon'
import { openPalette } from './paletteEvent'

export function SearchButton() {
  return (
    <button type="button" className="counter-search" onClick={openPalette} aria-keyshortcuts="Meta+K Control+K">
      <Icon name="search" size={15} />
      Search or jump to
      <kbd className="counter-kbd">⌘K</kbd>
    </button>
  )
}
