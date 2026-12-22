'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { maxQuantity } from '@/lib/cart'
import { useCart } from '../cart/CartProvider'
import { AddToCart, type BuyableProduct } from '../product/AddToCart'
import { ProductColorProvider, useProductColor } from '../product/ProductColor'
import { useStore } from '../StoreContext'
import { Price } from '../ui/Price'
import { Icon, Sheet } from '../ui/Sheet'

// The + on a product card. Products without options go straight into the cart; the rest open a
// sheet to pick a size and color.
export function QuickAdd({ product, cover }: { product: BuyableProduct; cover: string | null }) {
  const { items, add, open: openCart } = useCart()
  const [open, setOpen] = useState(false)
  const hasOptions = product.sizes.length > 1 || product.colors.length > 1

  const onClick = () => {
    if (hasOptions) return setOpen(true)
    const line = { productId: product.id, size: product.sizes[0] ?? null, color: product.colors[0]?.name ?? null, stock: product.stock }
    const held = items.filter((item) => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0)
    if (maxQuantity(items, line) - held > 0) {
      add({ ...line, slug: product.slug, title: product.title, price: product.price, image: product.image, quantity: 1 })
    }
    openCart()
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label={`${hasOptions ? 'Choose options for' : 'Add to cart:'} ${product.title}`}
        aria-haspopup={hasOptions ? 'dialog' : undefined}
        className="surface absolute bottom-2 right-2 z-10 flex size-11 items-center justify-center rounded-full transition duration-200 hover:bg-fg hover:text-bg active:scale-95 sm:bottom-3 sm:right-3 lg:translate-y-1 lg:opacity-0 lg:focus-visible:translate-y-0 lg:focus-visible:opacity-100 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
      >
        <Icon name="plus" />
      </button>
      {hasOptions && (
        <Sheet open={open} onClose={() => setOpen(false)} label={product.title} side="center">
          {open && (
            <ProductColorProvider initial={product.colors.length === 1 ? product.colors[0].name : null}>
              <QuickAddBody product={product} cover={cover} onClose={() => setOpen(false)} />
            </ProductColorProvider>
          )}
        </Sheet>
      )}
    </>
  )
}

function QuickAddBody({ product, cover, onClose }: { product: BuyableProduct; cover: string | null; onClose: () => void }) {
  const { currency, locale } = useStore()
  const { color } = useProductColor()
  const src = product.colors.find((option) => option.name === color)?.image ?? cover
  return (
    <div className="grid min-h-0 grid-cols-1 overflow-y-auto sm:grid-cols-[1fr_1.15fr]">
      <div className="relative hidden min-h-[26rem] bg-soft sm:block">{src && <Image src={src} alt="" fill sizes="26rem" className="object-cover" />}</div>
      <div className="p-5 sm:p-8">
        <div className="mb-6 flex items-start gap-4">
          <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-[min(var(--store-radius),12px)] bg-soft sm:hidden">
            {src && <Image src={src} alt="" fill sizes="80px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl leading-tight">{product.title}</h2>
            <Price price={product.price} was={product.was} currency={currency} locale={locale} className="mt-2 text-lg" />
          </div>
          <button type="button" className="icon-btn -mr-2 -mt-2" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <AddToCart product={product} onAdded={onClose} />
        <Link href={`/products/${product.slug}`} className="link mt-5 inline-block py-2 text-sm">
          See full details
        </Link>
      </div>
    </div>
  )
}
