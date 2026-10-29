'use client'

import Link from 'next/link'

import { useCart } from './CartProvider'

export function CartLink() {
  const { count, ready } = useCart()
  return (
    <Link href="/cart" className="relative text-sm font-medium" aria-label={`Cart, ${count} items`}>
      Cart
      {ready && count > 0 && (
        <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs text-white">
          {count}
        </span>
      )}
    </Link>
  )
}
