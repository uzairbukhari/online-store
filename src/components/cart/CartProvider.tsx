'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type CartItem = {
  productId: number
  slug: string
  title: string
  price: number
  image?: string | null
  size?: string | null
  color?: string | null
  quantity: number
}

type CartContextValue = {
  items: CartItem[]
  count: number
  subtotal: number
  ready: boolean
  add: (item: CartItem) => void
  setQuantity: (key: string, quantity: number) => void
  remove: (key: string) => void
  clear: () => void
}

export const cartKey = (item: Pick<CartItem, 'productId' | 'size' | 'color'>) =>
  `${item.productId}|${item.size ?? ''}|${item.color ?? ''}`

const CartContext = createContext<CartContextValue | null>(null)

// Cart lives in localStorage per store; the server re-prices everything at checkout.
export function CartProvider({ storeSlug, children }: { storeSlug: string; children: React.ReactNode }) {
  const storageKey = `cart:${storeSlug}`
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      if (Array.isArray(saved)) setItems(saved)
    } catch {
      // Unreadable storage: start with an empty cart.
    }
    setReady(true)
  }, [storageKey])

  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(items))
    } catch {
      // Storage full or blocked: cart still works for this visit.
    }
  }, [items, ready, storageKey])

  const add = useCallback((item: CartItem) => {
    setItems((current) => {
      const key = cartKey(item)
      const existing = current.find((line) => cartKey(line) === key)
      if (!existing) return [...current, item]
      return current.map((line) =>
        cartKey(line) === key ? { ...line, quantity: Math.min(20, line.quantity + item.quantity) } : line,
      )
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      current.map((line) => (cartKey(line) === key ? { ...line, quantity: Math.max(1, Math.min(20, quantity)) } : line)),
    )
  }, [])

  const remove = useCallback((key: string) => {
    setItems((current) => current.filter((line) => cartKey(line) !== key))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(
    () => ({
      items,
      ready,
      count: items.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: items.reduce((sum, line) => sum + line.price * line.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, ready, add, setQuantity, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
