import Image from 'next/image'
import Link from 'next/link'

import { formatMoney } from '@/lib/money'
import { mediaOf } from '@/lib/media'
import { ziinaReady } from '@/lib/payments'
import type { SocialLink } from '@/lib/social'
import { placeFor, zoneFor } from '@/lib/storeTime'
import type { Category, Tenant } from '@/payload-types'
import { LiveClock } from './LiveClock'

type Props = {
  store: Tenant
  categories: Category[]
  pages: { title: string; slug: string }[]
  socials: SocialLink[]
  whatsapp: string | null
}

export function StudioFooter({ store, categories, pages, socials, whatsapp }: Props) {
  const logo = mediaOf(store.logo)
  const heading = store.footerHeading?.trim() || (whatsapp ? 'Not sure about a size or a color? Ask us before you order.' : 'Find the piece you will keep reaching for.')
  const free = store.freeShippingThreshold
  const promises = [
    ...(store.codEnabled ? ['Cash on delivery'] : []),
    ...(ziinaReady(store) ? ['Secure card payment'] : []),
    free ? `Free delivery over ${formatMoney(free, store.currency, store.locale ?? undefined)}` : 'Delivery nationwide',
  ]
  const columns: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
    {
      title: 'Shop',
      links: [{ label: 'All products', href: '/products' }, ...categories.slice(0, 7).map(({ title, slug }) => ({ label: title, href: `/products?category=${slug}` }))],
    },
    { title: 'Help', links: pages.map(({ title, slug }) => ({ label: title, href: `/${slug}` })) },
    {
      title: 'Follow',
      links: [
        ...socials.map(({ label, url }) => ({ label, href: url, external: true })),
        ...(whatsapp ? [{ label: 'WhatsApp', href: whatsapp, external: true }] : []),
      ],
    },
  ].filter(({ links }) => links.length)
  const linkClass = 'inline-flex min-h-9 items-center text-sm text-muted transition hover:text-fg'

  return (
    <footer className="site-footer mt-28 overflow-hidden lg:mt-40">
      <div className="container-store flex flex-col justify-between gap-16 lg:flex-row">
        <div className="max-w-lg">
          {logo?.url && (
            <Image src={logo.url} alt="" width={logo.width ?? 160} height={logo.height ?? 160} className="mb-6 h-16 w-auto object-contain" />
          )}
          <p className="font-semibold uppercase text-muted">{store.name}</p>
          <p className="mt-2 text-balance text-2xl font-semibold uppercase leading-[1.2] sm:text-[1.75rem]">{heading}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn">
                Chat on WhatsApp
              </a>
            )}
            <Link href="/products" className={whatsapp ? 'btn-outline' : 'btn'}>
              Shop all
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-10 gap-y-10 sm:flex sm:gap-x-16">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="mb-3 text-sm font-semibold uppercase">{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.external ? (
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <ul className="studio-facts container-store mt-20 lg:mt-32">
        <li>
          © {new Date().getFullYear()} {store.name}
        </li>
        <li>{promises.slice(0, 2).join(' · ')}</li>
        <li>
          <LiveClock zone={zoneFor(store.currency)} place={placeFor(store.currency)} />
        </li>
        <li>Prices in {store.currency}</li>
      </ul>
      {/* Extra room on phones so the WhatsApp bubble never covers the last line. */}
      <div aria-hidden className={`marquee-track studio-wordmark mt-6 ${whatsapp ? 'pb-20 lg:pb-4' : 'pb-4'}`}>
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className="shrink-0 pr-[0.6em]">
            {store.name}
          </span>
        ))}
      </div>
    </footer>
  )
}
