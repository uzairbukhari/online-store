'use client'

import Link from 'next/link'
import { useState } from 'react'

import { useCart } from './cart/CartProvider'
import { useProductColor } from './ProductColor'

type Props = {
  product: {
    id: number
    slug: string
    title: string
    price: number
    image?: string | null
    stock?: number | null
    sizes: string[]
    colors: { name: string; hex?: string | null; image?: string | null }[]
  }
}

export function AddToCart({ product }: Props) {
  const { add } = useCart()
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null)
  const { color, setColor } = useProductColor()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  const soldOut = product.stock === 0
  const missing = (product.sizes.length && !size) || (product.colors.length && !color)
  const maxQty = Math.min(20, typeof product.stock === 'number' ? product.stock : 20)
  const needsColor = product.colors.length > 0 && !color
  const needsSize = product.sizes.length > 0 && !size
  const missingLabel =
    needsColor && needsSize ? 'Select color and size' : needsColor ? 'Select a color' : needsSize ? 'Select a size' : null

  const onAdd = () => {
    if (missing || soldOut) return
    add({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      price: product.price,
      image: product.colors.find((option) => option.name === color)?.image ?? product.image,
      size,
      color,
      quantity,
    })
    setAdded(true)
  }

  return (
    <div className="space-y-6">
      {product.colors.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            Color{color ? `: ${color}` : ''}
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.colors.map((option) => (
              <button
                key={option.name}
                type="button"
                onClick={() => setColor(option.name)}
                aria-pressed={color === option.name}
                className={`flex items-center gap-2 rounded-store border px-3 py-2 text-sm ${color === option.name ? 'border-fg' : 'border-line'}`}
              >
                {option.hex && (
                  <span className="h-4 w-4 rounded-full border border-line" style={{ background: option.hex }} />
                )}
                {option.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {product.sizes.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Size{size ? `: ${size}` : ''}</legend>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setSize(option)}
                aria-pressed={size === option}
                className={`min-w-12 rounded-store border px-3 py-2 text-sm ${size === option ? 'border-fg bg-fg text-bg' : 'border-line'}`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex gap-3">
        <div className="flex shrink-0 items-center rounded-store border border-line" role="group" aria-label="Quantity">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={soldOut || quantity <= 1}
            aria-label="Decrease quantity"
            className="h-full px-3 text-lg disabled:opacity-30"
          >
            −
          </button>
          <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(maxQty, value + 1))}
            disabled={soldOut || quantity >= maxQty}
            aria-label="Increase quantity"
            className="h-full px-3 text-lg disabled:opacity-30"
          >
            +
          </button>
        </div>
        <button type="button" className="btn flex-1 whitespace-nowrap" onClick={onAdd} disabled={Boolean(missing) || soldOut}>
          {soldOut ? 'Sold out' : missingLabel ?? 'Add to cart'}
        </button>
      </div>

      {added && (
        <p className="text-sm" role="status">
          Added to cart.{' '}
          <Link href="/cart" className="underline underline-offset-4">
            View cart
          </Link>
        </p>
      )}
    </div>
  )
}
