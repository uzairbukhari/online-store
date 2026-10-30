'use client'

import Link from 'next/link'

import { useCart } from './CartProvider'

export function CartLink() {
  const { count, ready } = useCart()
  return (
    <Link
      href="/cart"
      className="relative flex size-11 items-center justify-center rounded-full transition hover:bg-fg/5"
      aria-label={`Cart, ${count} items`}
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {ready && count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold leading-none text-on-accent ring-2 ring-bg">
          {count}
        </span>
      )}
    </Link>
  )
}
