'use client'

import { Icon } from '../ui/Icon'
import { openPalette } from './paletteEvent'

export function TopSearch() {
  return (
    <button type="button" className="counter-top-action" onClick={openPalette} aria-label="Search or jump to">
      <Icon name="search" size={15} />
      <span>Search</span>
    </button>
  )
}
