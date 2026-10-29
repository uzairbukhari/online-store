import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { CartLink } from '@/components/cart/CartLink'
import { CartProvider } from '@/components/cart/CartProvider'
import { StoreProvider } from '@/components/StoreContext'
import { mediaOf } from '@/lib/media'
import { getCategories, getStore } from '@/lib/store'
import { googleFontsHref, themeStyle } from '@/lib/theme'
import './styles.css'

// Every page depends on the request host (which store), so never prerender at build time.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore()
  if (!store) return { title: 'Store not found' }
  const icon = mediaOf(store.icon)?.url
  return {
    title: { default: store.name, template: `%s | ${store.name}` },
    description: store.tagline ?? undefined,
    icons: icon ? { icon, apple: icon } : undefined,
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

  const categories = await getCategories(store.id)
  const logo = mediaOf(store.logo)
  const wideLogo = Boolean(logo?.url && logo.width && logo.height && logo.width / logo.height > 1.6)

  return (
    <html lang={(store.locale ?? 'en').split('-')[0]}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={googleFontsHref(store)} />
      </head>
      <body style={themeStyle(store)} className="flex min-h-screen flex-col antialiased">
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
            <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
              <div className="container-store flex h-20 items-center justify-between gap-6">
                <Link href="/" className="flex shrink-0 items-center gap-3 font-heading text-2xl tracking-tight">
                  {logo?.url && (
                    <Image
                      src={logo.url}
                      alt={wideLogo ? store.name : ''}
                      width={logo.width ?? 160}
                      height={logo.height ?? 160}
                      priority
                      className={wideLogo ? 'h-12 w-auto max-w-[200px] object-contain' : 'size-12 rounded-store object-contain'}
                    />
                  )}
                  {/* A square mark needs the name beside it to read as a brand. */}
                  {!wideLogo && <span>{store.name}</span>}
                </Link>
                <nav className="hidden items-center gap-6 text-sm md:flex">
                  <Link href="/products">Shop all</Link>
                  {categories.slice(0, 5).map((category) => (
                    <Link key={category.id} href={`/products?category=${category.slug}`}>
                      {category.title}
                    </Link>
                  ))}
                </nav>
                <div className="flex items-center gap-3">
                  <Link href="/products" className="text-sm md:hidden">
                    Shop
                  </Link>
                  <CartLink />
                </div>
              </div>
            </header>
            <main className="flex-1">{children}</main>
            <footer className="mt-16 border-t border-line bg-soft">
              <div className="container-store flex flex-col gap-2 py-10 text-sm text-muted sm:flex-row sm:justify-between">
                <p>
                  © {new Date().getFullYear()} {store.name}
                </p>
                <p>Cash on delivery available</p>
              </div>
            </footer>
          </CartProvider>
        </StoreProvider>
      </body>
    </html>
  )
}
