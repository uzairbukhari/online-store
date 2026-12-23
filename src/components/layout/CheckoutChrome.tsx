'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

// Checkout drops the menus, search and footer columns so nothing pulls the shopper away.
export function CheckoutChrome({ checkout = null, children }: { checkout?: ReactNode; children: ReactNode }) {
  return usePathname().startsWith('/checkout') ? checkout : children
}
