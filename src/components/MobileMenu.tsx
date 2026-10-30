'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import type { SocialLink } from '@/lib/social'
import { SocialIcons } from './SocialIcons'

type Props = {
  storeName: string
  categories: { title: string; slug?: string | null }[]
  socials: SocialLink[]
}

export function MobileMenu({ storeName, categories, socials }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="flex size-11 items-center justify-center rounded-full transition hover:bg-fg/5 md:hidden"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      </button>

      <div
        className={`fixed inset-0 z-50 md:hidden ${open ? '' : 'pointer-events-none'}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <nav
          className={`absolute inset-y-0 left-0 flex w-[min(22rem,88vw)] flex-col gap-8 overflow-y-auto bg-bg p-6 shadow-2xl transition-transform duration-300 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex items-center justify-between">
            <span className="font-heading text-xl">{storeName}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="flex size-10 items-center justify-center rounded-full hover:bg-fg/5"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <form action="/products" role="search">
            <input name="q" placeholder="Search products" className="input" aria-label="Search products" />
          </form>

          <ul className="flex flex-col">
            {[{ title: 'Shop all', href: '/products' }, ...categories.map((c) => ({ title: c.title, href: `/products?category=${c.slug}` }))].map(
              (item, index) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between border-b border-line py-4 font-heading text-2xl transition hover:text-accent"
                    style={{ transitionDelay: open ? `${index * 30}ms` : undefined }}
                  >
                    {item.title}
                    <span aria-hidden className="text-base text-muted">
                      →
                    </span>
                  </Link>
                </li>
              ),
            )}
          </ul>

          <div className="mt-auto space-y-3">
            {socials.length > 0 && <p className="text-xs uppercase tracking-[0.2em] text-muted">Follow us</p>}
            <SocialIcons links={socials} />
          </div>
        </nav>
      </div>
    </>
  )
}
