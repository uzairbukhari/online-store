import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { CartDrawer } from '@/components/cart/CartDrawer'
import { CartLink } from '@/components/cart/CartLink'
import { CartProvider } from '@/components/cart/CartProvider'
import { CinemaFooter } from '@/components/cinema/CinemaFooter'
import { CinemaMotion } from '@/components/cinema/CinemaMotion'
import { HeaderTone } from '@/components/cinema/HeaderTone'
import { RollText } from '@/components/cinema/RollText'
import { FeatureIcon } from '@/components/FeatureIcon'
import { CheckoutChrome } from '@/components/layout/CheckoutChrome'
import { NavLinks } from '@/components/layout/NavLinks'
import { NavProgress } from '@/components/layout/NavProgress'
import { SearchPanel } from '@/components/layout/SearchPanel'
import { MobileMenu } from '@/components/MobileMenu'
import { PreviewBridge } from '@/components/PreviewBridge'
import { SocialIcons } from '@/components/SocialIcons'
import { StoreProvider } from '@/components/StoreContext'
import { Opening } from '@/components/studio/Opening'
import { SmoothScroll } from '@/components/studio/SmoothScroll'
import { StudioFooter } from '@/components/studio/StudioFooter'
import { Icon } from '@/components/ui/Sheet'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import { mediaOf } from '@/lib/media'
import { ziinaReady } from '@/lib/payments'
import { safeHref, socialLinks, whatsappLink } from '@/lib/social'
import { getCategories, getPageLinks, getStore, isPreview } from '@/lib/store'
import { resolveTheme, themeAttrs, themeFontHrefs, themeStyle } from '@/lib/theme'
import './styles.css'
import './cinema.css'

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
        <body className="flex min-h-screen items-center justify-center bg-[#f6f6f7] p-6 text-[#18181b]">
          <main className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 shadow-sm">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 9 5.5 4h13L20 9M4 9h16v2a3 3 0 0 1-5.3 2 3 3 0 0 1-5.4 0A3 3 0 0 1 4 11zM5 14v6h14v-6" />
            </svg>
            <h1 className="mt-6 text-2xl font-semibold">No store at this address yet</h1>
            <p className="mt-2 leading-relaxed text-black/60">
              If this is your store, open it in the admin, go to General and add this domain. If you followed a link, check the address.
            </p>
            {/* A plain link: the admin is a separate app shell. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/admin" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-[#18181b] px-5 text-sm font-semibold text-white">
              Open the admin
            </a>
          </main>
        </body>
      </html>
    )
  }

  const [categories, preview, pageLinks] = await Promise.all([getCategories(store.id), isPreview(), getPageLinks(store.id)])
  const theme = resolveTheme(store)
  const logo = mediaOf(store.logo)
  const wideLogo = Boolean(logo?.url && logo.width && logo.height && logo.width / logo.height > 1.6)
  const socials = socialLinks(store.socials)
  const menu = categories.map(({ title, slug }) => ({ title, slug }))
  const whatsapp = store.whatsappButton ? whatsappLink(store.whatsappNumber, store.whatsappMessage) : null

  const studio = theme.preset === 'studio'
  const cinema = theme.preset === 'cinema'
  const menuProps = { storeName: store.name, categories: menu, pages: pageLinks, socials, whatsapp }

  const brand = cinema ? (
    <Link href="/" className="cinema-brand" aria-label={store.name}>
      <RollText>{store.name.trim().split(/\s+/)[0]}</RollText>
    </Link>
  ) : studio ? (
    <Link href="/" className="flex shrink-0 items-center text-xl font-bold uppercase tracking-tight sm:text-2xl" aria-label={store.name}>
      {wideLogo && logo?.url ? (
        <Image src={logo.url} alt="" width={logo.width ?? 160} height={logo.height ?? 40} priority className="h-9 w-auto max-w-[160px] object-contain" />
      ) : (
        // Just the first word, like a mark. The full name is on the hero and in the footer.
        `${store.name.trim().split(/\s+/)[0]}.`
      )}
    </Link>
  ) : (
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
  )

  const app = (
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
        <NavProgress />
        <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80]">
          Skip to content
        </a>
        <CheckoutChrome>{store.announcement && <Announcement text={store.announcement} href={store.announcementHref} />}</CheckoutChrome>

        <header className="site-header">
          <CheckoutChrome
            checkout={
              <div className="site-header-inner container-store flex items-center justify-between gap-4">
                {brand}
                <Link href="/cart" className="link flex min-h-11 items-center gap-2 text-sm">
                  <Icon name="lock" size={16} />
                  Back to cart
                </Link>
              </div>
            }
          >
            {cinema ? (
              <nav className="site-header-inner cinema-nav" aria-label="Main">
                {brand}
                <Link href="/products" className="nav-word max-sm:hidden">
                  <RollText>Shop</RollText>
                </Link>
                <MobileMenu
                  {...menuProps}
                  label={
                    <>
                      <span className="sm:hidden">
                        <RollText>Menu</RollText>
                      </span>
                      <span className="max-sm:hidden">
                        <RollText>Collections</RollText>
                      </span>
                    </>
                  }
                />
                <SearchPanel categories={menu} label={<RollText>Search</RollText>} />
                <CartLink label="Cart">
                  <RollText>Cart</RollText>
                </CartLink>
              </nav>
            ) : studio ? (
              <div className="site-header-inner container-store flex items-center justify-between gap-4">
                {brand}
                <nav className="nav-words" aria-label="Main">
                  <Link href="/" className="nav-word max-sm:hidden">
                    Home
                  </Link>
                  <Link href="/products" className="nav-word">
                    Shop
                  </Link>
                  <MobileMenu
                    {...menuProps}
                    label={
                      <>
                        <span className="sm:hidden">Menu</span>
                        <span className="max-sm:hidden">Collections</span>
                      </>
                    }
                  />
                  <SearchPanel categories={menu} label="Search" />
                  <CartLink label="Cart" />
                </nav>
              </div>
            ) : (
              <div className="site-header-inner container-store grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)]">
                <div className="flex min-w-0 items-center gap-1">
                  <MobileMenu {...menuProps} />
                  {brand}
                </div>
                <NavLinks categories={menu} />
                <div className="flex items-center justify-end">
                  <SearchPanel categories={menu} />
                  <CartLink />
                </div>
              </div>
            )}
          </CheckoutChrome>
        </header>

        <main id="main" className="flex-1">{children}</main>

        <CheckoutChrome
          checkout={
            <footer className="site-footer container-store mt-12 border-t border-line py-6 text-xs text-muted">
              © {new Date().getFullYear()} {store.name}
            </footer>
          }
        >
          {cinema ? (
            <CinemaFooter store={store} pages={pageLinks} socials={socials} whatsapp={whatsapp} />
          ) : studio ? (
            <StudioFooter store={store} categories={categories} pages={pageLinks} socials={socials} whatsapp={whatsapp} />
          ) : (
            <footer className="site-footer mt-24 border-t border-line">
              <div className={`container-store grid grid-cols-2 gap-x-6 gap-y-12 py-16 ${pageLinks.length ? 'md:grid-cols-[1.5fr_1fr_1fr_1fr]' : 'md:grid-cols-[1.5fr_1fr_1fr]'}`}>
                <div className="col-span-2 space-y-5 md:col-span-1">
                  <p className="font-heading text-3xl tracking-tight">{store.name}</p>
                  {store.tagline && <p className="max-w-sm text-muted">{store.tagline}</p>}
                  <SocialIcons links={socials} />
                </div>
                <div>
                  <p className="mb-4 text-sm font-semibold">Shop</p>
                  <ul className="space-y-1 text-sm">
                    <li>
                      <Link href="/products" className="inline-flex min-h-9 items-center text-muted transition hover:text-fg">
                        All products
                      </Link>
                    </li>
                    {categories.slice(0, 6).map((category) => (
                      <li key={category.id}>
                        <Link href={`/products?category=${category.slug}`} className="inline-flex min-h-9 items-center text-muted transition hover:text-fg">
                          {category.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                {pageLinks.length > 0 && (
                  <div>
                    <p className="mb-4 text-sm font-semibold">Help</p>
                    <ul className="space-y-1 text-sm">
                      {pageLinks.map((page) => (
                        <li key={page.slug}>
                          <Link href={`/${page.slug}`} className="inline-flex min-h-9 items-center text-muted transition hover:text-fg">
                            {page.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="col-span-2 md:col-span-1">
                  <p className="mb-4 text-sm font-semibold">Why shop with us</p>
                  <ul className="space-y-3 text-sm">
                    {store.codEnabled && (
                      <li className="flex items-center gap-3">
                        <span className="text-accent-ink"><FeatureIcon name="cash" /></span> Cash on delivery
                      </li>
                    )}
                    {ziinaReady(store) && (
                      <li className="flex items-center gap-3">
                        <span className="text-accent-ink"><FeatureIcon name="shield" /></span> Secure card payment
                      </li>
                    )}
                    <li className="flex items-center gap-3">
                      <span className="text-accent-ink"><FeatureIcon name="truck" /></span> Delivery nationwide
                    </li>
                    {whatsapp && (
                      <li className="flex items-center gap-3">
                        <span className="text-accent-ink"><FeatureIcon name="chat" /></span>
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center text-muted transition hover:text-fg">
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
          )}
        </CheckoutChrome>

        <CartDrawer />
        {cinema && <HeaderTone />}
        {whatsapp && <WhatsAppButton href={whatsapp} />}
        {preview && <PreviewBridge theme={theme} />}
      </CartProvider>
    </StoreProvider>
  )

  return (
    // The opening animation marks <html> before React starts.
    <html lang={(store.locale ?? 'en').split('-')[0]} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {themeFontHrefs(store).map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
      </head>
      <body style={themeStyle(store)} {...themeAttrs(store)} className="flex min-h-screen flex-col antialiased">
        {(studio || cinema) && theme.motion !== 'none' && (
          <>
            {studio && store.openingAnimation !== false && !preview && <Opening name={store.name} />}
            <SmoothScroll />
          </>
        )}
        {cinema ? <CinemaMotion still={theme.motion === 'none'}>{app}</CinemaMotion> : app}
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
    <div className="announcement overflow-hidden py-2.5 text-[13px] font-medium" style={{ background: 'var(--btn-bg)', color: 'var(--btn-fg)' }}>
      <span className="sr-only">{text}</span>
      <div aria-hidden className="marquee-track">
        {items}
      </div>
    </div>
  )
  const link = safeHref(href)
  return link ? <Link href={link}>{strip}</Link> : strip
}
