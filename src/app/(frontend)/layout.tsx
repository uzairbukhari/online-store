import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { CartLink } from '@/components/cart/CartLink'
import { CartProvider } from '@/components/cart/CartProvider'
import { FeatureIcon } from '@/components/FeatureIcon'
import { MobileMenu } from '@/components/MobileMenu'
import { PreviewBridge } from '@/components/PreviewBridge'
import { SocialIcons } from '@/components/SocialIcons'
import { StoreProvider } from '@/components/StoreContext'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import { mediaOf } from '@/lib/media'
import { safeHref, socialLinks, whatsappLink } from '@/lib/social'
import { getCategories, getPageLinks, getStore, isPreview } from '@/lib/store'
import { googleFontsHref, resolveTheme, themeAttrs, themeStyle } from '@/lib/theme'
import './styles.css'

// Every page depends on the request host (which store), so never prerender at build time.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore()
  if (!store) return { title: 'Store not found' }
  const icon = mediaOf(store.icon)?.url
  const share = icon ?? mediaOf(store.logo)?.url
  const host = (await headers()).get('host')
  return {
    // Lets share and canonical URLs resolve against the domain the shopper is on.
    metadataBase: host ? new URL(`${/(^|\.)localhost(:|$)|^127\./.test(host) ? 'http' : 'https'}://${host}`) : undefined,
    title: { default: store.tagline ? `${store.name} | ${store.tagline}` : store.name, template: `%s | ${store.name}` },
    description: store.tagline ?? undefined,
    icons: icon ? { icon, apple: icon } : undefined,
    openGraph: {
      type: 'website',
      siteName: store.name,
      title: store.name,
      description: store.tagline ?? undefined,
      images: share ? [share] : undefined,
    },
    twitter: { card: share ? 'summary_large_image' : 'summary', title: store.name, description: store.tagline ?? undefined },
  }
}

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const store = await getStore()

  if (!store) {
    return (
      <html lang="en">
        <body className="flex min-h-screen items-center justify-center p-6 text-center">
          <div>
            <h1 className="text-2xl">Store not found</h1>
            <p className="mt-2 text-sm opacity-70">
              No store is configured for this domain. Add the domain to a store in the admin panel.
            </p>
          </div>
        </body>
      </html>
    )
  }

  const [categories, preview, pageLinks] = await Promise.all([getCategories(store.id), isPreview(), getPageLinks(store.id)])
  const theme = resolveTheme(store)
  const logo = mediaOf(store.logo)
  const wideLogo = Boolean(logo?.url && logo.width && logo.height && logo.width / logo.height > 1.6)
  const socials = socialLinks(store.socials)
  const whatsapp = store.whatsappButton ? whatsappLink(store.whatsappNumber, store.whatsappMessage) : null

  return (
    <html lang={(store.locale ?? 'en').split('-')[0]}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={googleFontsHref(store)} />
      </head>
      <body style={themeStyle(store)} {...themeAttrs(store)} className="flex min-h-screen flex-col antialiased">
        <StoreProvider
          store={{
            name: store.name,
            slug: store.slug,
            currency: store.currency,
            locale: store.locale ?? 'en-US',
            shippingFee: store.shippingFee ?? 0,
            codFee: store.codFee ?? 0,
            freeShippingThreshold: store.freeShippingThreshold ?? null,
          }}
        >
          <CartProvider storeSlug={store.slug}>
            {store.announcement && <Announcement text={store.announcement} href={store.announcementHref} />}

            <header className="site-header">
              <div className="site-header-inner container-store flex items-center justify-between gap-4">
                <div className="flex items-center gap-1">
                  <MobileMenu
                    storeName={store.name}
                    categories={categories.map(({ title, slug }) => ({ title, slug }))}
                    socials={socials}
                  />
                  <Link href="/" className="flex shrink-0 items-center gap-3 font-heading text-xl tracking-tight sm:text-2xl">
                    {logo?.url && (
                      <Image
                        src={logo.url}
                        alt={wideLogo ? store.name : ''}
                        width={logo.width ?? 160}
                        height={logo.height ?? 160}
                        priority
                        className={wideLogo ? 'h-10 w-auto max-w-[180px] object-contain sm:h-12' : 'size-10 rounded-store object-contain sm:size-12'}
                      />
                    )}
                    {/* A square mark needs the name beside it to read as a brand. */}
                    {!wideLogo && (
                      <span className="flex flex-col leading-tight">
                        <span>{store.name}</span>
                        {store.tagline && <span className="hidden text-[11px] font-normal tracking-wide text-muted sm:block">{store.tagline}</span>}
                      </span>
                    )}
                  </Link>
                </div>
                <nav className="hidden items-center gap-1 text-sm md:flex">
                  <Link href="/products" className="rounded-full px-3 py-2 transition hover:bg-fg/5">
                    Shop all
                  </Link>
                  {categories.slice(0, 5).map((category) => (
                    <Link
                      key={category.id}
                      href={`/products?category=${category.slug}`}
                      className="rounded-full px-3 py-2 transition hover:bg-fg/5"
                    >
                      {category.title}
                    </Link>
                  ))}
                </nav>
                <div className="flex items-center gap-1">
                  <Link
                    href="/products"
                    aria-label="Search products"
                    className="flex size-11 items-center justify-center rounded-full transition hover:bg-fg/5"
                  >
                    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="m20 20-4.2-4.2" />
                    </svg>
                  </Link>
                  <CartLink />
                </div>
              </div>
            </header>

            <main className="flex-1">{children}</main>

            <footer className="relative mt-24 overflow-hidden border-t border-line">
              <div className={`container-store grid gap-12 py-16 ${pageLinks.length ? 'md:grid-cols-[1.5fr_1fr_1fr_1fr]' : 'md:grid-cols-[1.5fr_1fr_1fr]'}`}>
                <div className="space-y-5">
                  <p className="font-heading text-3xl tracking-tight">{store.name}</p>
                  {store.tagline && <p className="max-w-sm text-muted">{store.tagline}</p>}
                  <SocialIcons links={socials} />
                </div>
                <div>
                  <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Shop</p>
                  <ul className="space-y-2.5 text-sm">
                    <li>
                      <Link href="/products" className="transition hover:text-accent">
                        All products
                      </Link>
                    </li>
                    {categories.slice(0, 6).map((category) => (
                      <li key={category.id}>
                        <Link href={`/products?category=${category.slug}`} className="transition hover:text-accent">
                          {category.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                {pageLinks.length > 0 && (
                  <div>
                    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Help</p>
                    <ul className="space-y-2.5 text-sm">
                      {pageLinks.map((page) => (
                        <li key={page.slug}>
                          <Link href={`/${page.slug}`} className="transition hover:text-accent">
                            {page.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Why shop with us</p>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-center gap-3">
                      <span className="text-accent"><FeatureIcon name="cash" /></span> Cash on delivery
                    </li>
                    <li className="flex items-center gap-3">
                      <span className="text-accent"><FeatureIcon name="truck" /></span> Delivery nationwide
                    </li>
                    {whatsapp && (
                      <li className="flex items-center gap-3">
                        <span className="text-accent"><FeatureIcon name="chat" /></span>
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="transition hover:text-accent">
                          Chat on WhatsApp
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
              <div className="border-t border-line">
                {/* Extra bottom room on small screens so the WhatsApp bubble never covers this row. */}
                <div
                  className={`container-store flex flex-col gap-2 pt-6 text-xs text-muted sm:flex-row sm:justify-between ${whatsapp ? 'pb-24 lg:pb-6' : 'pb-6'}`}
                >
                  <p>
                    © {new Date().getFullYear()} {store.name}. All rights reserved.
                  </p>
                  <p>Prices in {store.currency}</p>
                </div>
              </div>
            </footer>

            {whatsapp && <WhatsAppButton href={whatsapp} />}
            {preview && <PreviewBridge theme={theme} />}
          </CartProvider>
        </StoreProvider>
      </body>
    </html>
  )
}

function Announcement({ text, href }: { text: string; href?: string | null }) {
  // Two identical halves so the -50% marquee loop is seamless.
  const items = Array.from({ length: 16 }, (_, index) => (
    <span key={index} className="flex items-center gap-8 pr-8">
      {text}
      <span aria-hidden className="opacity-60">
        ✦
      </span>
    </span>
  ))
  const strip = (
    <div className="overflow-hidden py-2 text-xs font-medium uppercase tracking-[0.18em]" style={{ background: 'var(--btn-bg)', color: 'var(--btn-fg)' }}>
      <span className="sr-only">{text}</span>
      <div aria-hidden className="marquee-track">
        {items}
      </div>
    </div>
  )
  const link = safeHref(href)
  return link ? <Link href={link}>{strip}</Link> : strip
}
