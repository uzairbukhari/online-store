'use client'

import type { ReactNode } from 'react'

import { Icon } from '../ui/Sheet'
import { useCart } from './CartProvider'

// `label` swaps the icon for a word and a count, for headers that are all text. `children` draws that word another way.
export function CartLink({ label, children }: { label?: string; children?: ReactNode }) {
  const { count, ready, open } = useCart()
  if (label) {
    return (
      <button type="button" onClick={open} className="nav-word" aria-label={`${label}, ${count} ${count === 1 ? 'item' : 'items'}`} aria-haspopup="dialog">
        {children ?? label}
        {ready && count > 0 && (
          <span key={count} className="pop num ml-1 inline-block">
            ({count})
          </span>
        )}
      </button>
    )
  }
  return (
    <button type="button" onClick={open} className="icon-btn relative" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} aria-haspopup="dialog">
      <Icon name="bag" size={22} />
      {ready && count > 0 && (
        // Re-keyed so the badge pops each time the count changes.
        <span
          key={count}
          className="pop num absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold leading-none text-on-accent ring-2 ring-bg"
        >
          {count}
        </span>
      )}
    </button>
  )
}
