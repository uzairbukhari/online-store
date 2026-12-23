'use client'

import Image from 'next/image'
import Link from 'next/link'

import { maxQuantity } from '@/lib/cart'
import { useStore } from '../StoreContext'
import { QuantityStepper } from '../ui/QuantityStepper'
import { Icon } from '../ui/Sheet'
import { cartKey, useCart } from './CartProvider'

// Cart rows, shared by the drawer and the cart page.
export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const { items, setQuantity, remove } = useCart()
  const { money } = useStore()
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => {
        const key = cartKey(item)
        const max = maxQuantity(items, item)
        const options = [item.size, item.color].filter(Boolean).join(' / ')
        return (
          <li key={key} className="flex gap-4 py-5">
            <Link
              href={`/products/${item.slug}`}
              onClick={onNavigate}
              tabIndex={-1}
              aria-hidden
              className={`relative h-28 w-[5.6rem] shrink-0 overflow-hidden rounded-[min(var(--store-radius),12px)] bg-soft ${item.unavailable ? 'opacity-40' : ''}`}
            >
              {item.image && <Image src={item.image} alt="" fill sizes="90px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/products/${item.slug}`} onClick={onNavigate} className="line-clamp-2 font-medium leading-snug">
                    {item.title}
                  </Link>
                  {options && <p className="mt-0.5 text-sm text-muted">{options}</p>}
                </div>
                <p className={`num shrink-0 text-sm font-medium ${item.unavailable ? 'text-muted line-through' : ''}`}>{money(item.price * item.quantity)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                {item.unavailable ? (
                  <p className="text-sm font-medium text-danger">No longer available</p>
                ) : (
                  <div className="flex items-center gap-3">
                    <QuantityStepper size="sm" value={item.quantity} max={max} onChange={(value) => setQuantity(key, value)} label={`Quantity for ${item.title}`} />
                    {typeof item.stock === 'number' && item.quantity >= max && <span className="text-xs text-muted">All we have left</span>}
                  </div>
                )}
                <button type="button" onClick={() => remove(key)} className="icon-btn -mr-2 text-muted hover:text-fg" aria-label={`Remove ${item.title}`}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function CartNotices() {
  const { notices, removed, undoRemove } = useCart()
  return (
    <div aria-live="polite" className="empty:mb-0!">
      {notices.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-store bg-accent/10 px-4 py-3 text-sm">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      )}
      {removed && (
        <p className="mt-4 flex items-center justify-between gap-3 rounded-store bg-fg/5 px-4 py-2 text-sm">
          <span className="truncate">Removed {removed.title}</span>
          <button type="button" className="link min-h-10 shrink-0 font-medium" onClick={undoRemove}>
            Undo
          </button>
        </p>
      )}
    </div>
  )
}

export function EmptyCart({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-5 flex size-16 items-center justify-center rounded-full bg-fg/5">
        <Icon name="bag" size={26} />
      </span>
      <p className="font-heading text-2xl">Your cart is empty</p>
      <p className="mt-2 max-w-xs text-muted">Pieces you add will wait for you here.</p>
      <Link href="/products" className="btn mt-6" onClick={onNavigate}>
        Browse the shop
      </Link>
    </div>
  )
}
