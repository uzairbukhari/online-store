'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

type Props = { categories: { title: string; slug?: string | null }[] }

const MAX_INLINE = 5

export function NavLinks({ categories }: Props) {
  const pathname = usePathname()
  const category = useSearchParams().get('category')
  const onShop = pathname === '/products'
  const links = [
    { title: 'Shop all', href: '/products', active: onShop && !category },
    ...categories.slice(0, MAX_INLINE).map(({ title, slug }) => ({
      title,
      href: `/products?category=${slug}`,
      active: onShop && category === slug,
    })),
  ]
  return (
    // One line only: links that do not fit wrap out of view, and Shop all still leads to every category.
    <nav className="hidden h-11 flex-wrap items-center gap-x-1 overflow-hidden text-sm lg:flex" aria-label="Shop">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.active ? 'page' : undefined}
          className="relative whitespace-nowrap px-3 py-3 transition hover:text-accent-ink after:absolute after:inset-x-3 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
        >
          {link.title}
        </Link>
      ))}
    </nav>
  )
}
