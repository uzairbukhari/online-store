'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'

import type { SocialLink } from '@/lib/social'
import { SocialIcons } from './SocialIcons'
import { Icon, Sheet, SheetHeader } from './ui/Sheet'

type Props = {
  storeName: string
  categories: { title: string; slug?: string | null }[]
  pages: { title: string; slug: string }[]
  socials: SocialLink[]
  whatsapp: string | null
  // Replaces the menu icon with this, at every screen size.
  label?: ReactNode
}

export function MobileMenu({ storeName, categories, pages, socials, whatsapp, label }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const search = useSearchParams().toString()

  useEffect(() => setOpen(false), [pathname, search])

  const shop = [{ title: 'Shop all', href: '/products' }, ...categories.map((c) => ({ title: c.title, href: `/products?category=${c.slug}` }))]

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label ? undefined : 'Open menu'} aria-expanded={open} className={label ? 'nav-word' : 'icon-btn -ml-2 lg:hidden'}>
        {label ?? <Icon name="menu" size={22} />}
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} label="Menu" side="left">
        <SheetHeader title={storeName} onClose={() => setOpen(false)} />
        <nav className="flex flex-1 flex-col gap-8 overflow-y-auto overscroll-contain px-5 pb-8 pt-2">
          <ul>
            {shop.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center justify-between border-b border-line font-heading text-xl transition active:text-accent-ink"
                >
                  {item.title}
                  <Icon name="chevronRight" size={18} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          {(pages.length > 0 || whatsapp) && (
            <ul className="text-sm">
              {pages.map((page) => (
                <li key={page.slug}>
                  <Link href={`/${page.slug}`} onClick={() => setOpen(false)} className="flex min-h-11 items-center text-muted">
                    {page.title}
                  </Link>
                </li>
              ))}
              {whatsapp && (
                <li>
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-muted">
                    Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
          )}
          <div className="mt-auto">
            <SocialIcons links={socials} />
          </div>
        </nav>
      </Sheet>
    </>
  )
}
