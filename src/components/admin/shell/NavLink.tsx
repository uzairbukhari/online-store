'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

type NavLinkProps = { id?: string; href: string; exact?: boolean; className?: string; children: ReactNode }

export function NavLink({ id, href, exact, className = 'counter-nav-link', children }: NavLinkProps) {
  const pathname = usePathname()
  const active = pathname === href || (!exact && pathname.startsWith(`${href}/`))
  return (
    <Link id={id} href={href} className={className} aria-current={active ? 'page' : undefined} prefetch={false}>
      {children}
    </Link>
  )
}
