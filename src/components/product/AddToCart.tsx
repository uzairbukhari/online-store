'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { maxQuantity } from '@/lib/cart'
import { onColor } from '@/lib/theme'
import { useCart } from '../cart/CartProvider'
import { useStore } from '../StoreContext'
import { Price } from '../ui/Price'
import { QuantityStepper } from '../ui/QuantityStepper'
import { Icon } from '../ui/Sheet'
import { useProductColor } from './ProductColor'

export type BuyableProduct = {
  id: number
  slug: string
  title: string
  price: number
  was?: number | null
  image?: string | null
  stock?: number | null
  sizes: string[]
  colors: { name: string; hex?: string | null; image?: string | null }[]
}

type Props = {
  product: BuyableProduct
  // Called after adding, e.g. to close the quick add sheet.
  onAdded?: () => void
  // The full product page also gets Buy now and the bar that follows the shopper on phones.
  full?: boolean
}

export function AddToCart({ product, onAdded, full = false }: Props) {
  const { items, add, open } = useCart()
  const { currency, locale } = useStore()
  const router = useRouter()
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null)
  const { color, setColor } = useProductColor()
  const [quantity, setQuantity] = useState(1)
  const [asked, setAsked] = useState(false)
  const options = useRef<HTMLDivElement>(null)
  const actions = useRef<HTMLDivElement>(null)
  const [actionsVisible, setActionsVisible] = useState(true)

  const soldOut = product.stock === 0
  const needsColor = product.colors.length > 0 && !color
  const needsSize = product.sizes.length > 0 && !size
  // Counts what is already in the cart, so the shopper cannot ask for more than there is.
  const line = { productId: product.id, size, color, stock: product.stock }
  const inCart = items.find((item) => item.productId === product.id && (item.size ?? null) === size && (item.color ?? null) === color)?.quantity ?? 0
  const available = maxQuantity(items, line) - inCart
  const allInCart = !soldOut && !needsColor && !needsSize && available <= 0
  const amount = Math.max(1, Math.min(quantity, available))

  useEffect(() => {
    const element = actions.current
    if (!full || !element) return
    // The tall bottom margin counts buttons still below the screen as visible, so only scrolling past them shows the bar.
    const observer = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting), { rootMargin: '0px 0px 100000px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [full])

  const submit = (then: 'cart' | 'checkout') => {
    if (soldOut || (allInCart && then === 'cart')) return
    if (needsColor || needsSize) {
      setAsked(true)
      options.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      options.current?.querySelector<HTMLElement>('fieldset[data-missing] button')?.focus({ preventScroll: true })
      return
    }
    if (!allInCart) {
      add({
        productId: product.id,
        slug: product.slug,
        title: product.title,
        price: product.price,
        image: product.colors.find((option) => option.name === color)?.image ?? product.image,
        size,
        color,
        quantity: amount,
        stock: product.stock,
      })
    }
    setQuantity(1)
    onAdded?.()
    if (then === 'checkout') router.push('/checkout')
    else open()
  }

  const label = soldOut ? 'Sold out' : allInCart ? 'All we have is in your cart' : 'Add to cart'

  return (
    <div className="space-y-7">
      {(product.colors.length > 0 || product.sizes.length > 0) && (
        <div ref={options} className="space-y-6">
          {product.colors.length > 0 && (
            <fieldset data-missing={needsColor || undefined} disabled={soldOut}>
              <legend className="mb-3 text-sm">
                <span className="font-medium">Color</span>
                {color && <span className="text-muted"> {color}</span>}
                {asked && needsColor && <Ask>Choose a color</Ask>}
              </legend>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((option) =>
                  option.hex ? (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => setColor(option.name)}
                      aria-pressed={color === option.name}
                      aria-label={option.name}
                      title={option.name}
                      className="relative flex size-11 items-center justify-center rounded-full border border-fg/20 ring-offset-2 ring-offset-bg transition hover:border-fg/60 disabled:opacity-40 aria-pressed:ring-2 aria-pressed:ring-fg"
                      style={{ background: option.hex, color: onColor(option.hex) }}
                    >
                      {color === option.name && <Icon name="check" size={18} />}
                    </button>
                  ) : (
                    <button key={option.name} type="button" onClick={() => setColor(option.name)} aria-pressed={color === option.name} className="chip min-h-11">
                      {option.name}
                    </button>
                  ),
                )}
              </div>
            </fieldset>
          )}

          {product.sizes.length > 0 && (
            <fieldset data-missing={needsSize || undefined} disabled={soldOut}>
              <legend className="mb-3 text-sm">
                <span className="font-medium">Size</span>
                {size && <span className="text-muted"> {size}</span>}
                {asked && needsSize && <Ask>Choose a size</Ask>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSize(option)}
                    aria-pressed={size === option}
                    className="chip min-h-11 min-w-14 justify-center disabled:text-muted disabled:line-through"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      )}

      <div ref={actions} className="space-y-3">
        <div className="flex gap-3">
          {!soldOut && <QuantityStepper value={amount} max={Math.max(1, available)} onChange={setQuantity} label="Quantity" />}
          <button type="button" className="btn min-h-12 flex-1" onClick={() => submit('cart')} disabled={soldOut || allInCart}>
            {label}
          </button>
        </div>
        {full && !soldOut && (
          <button type="button" className="btn-outline min-h-12 w-full" onClick={() => submit('checkout')}>
            Buy now
          </button>
        )}
      </div>

      {full && (
        <div
          inert={actionsVisible}
          className={`no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-300 ease-sheet lg:hidden ${actionsVisible ? 'translate-y-full' : ''}`}
        >
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{product.title}</p>
              <Price price={product.price} was={product.was} currency={currency} locale={locale} className="text-sm" />
            </div>
            <button type="button" className="btn min-h-12 shrink-0" onClick={() => submit('cart')} disabled={soldOut || allInCart}>
              {soldOut ? 'Sold out' : allInCart ? 'In your cart' : needsColor || needsSize ? 'Choose options' : 'Add to cart'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Ask({ children }: { children: string }) {
  return (
    <span role="alert" className="ml-3 font-medium text-danger">
      {children}
    </span>
  )
}
