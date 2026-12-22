'use client'

import { Icon } from '../ui/Sheet'
import { useCart } from './CartProvider'

export function CartLink() {
  const { count, ready, open } = useCart()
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
