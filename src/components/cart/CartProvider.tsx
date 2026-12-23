'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { readCart } from '@/app/(frontend)/cart/actions'
import { cartKey, maxQuantity, MAX_QTY, reconcileCart, type CartItem } from '@/lib/cart'

export { cartKey, type CartItem }

type CartContextValue = {
  items: CartItem[]
  count: number
  subtotal: number
  ready: boolean
  // What changed since the shopper last looked: prices, stock, removed products.
  notices: string[]
  hasUnavailable: boolean
  isOpen: boolean
  open: () => void
  close: () => void
  add: (item: CartItem) => void
  setQuantity: (key: string, quantity: number) => void
  remove: (key: string) => void
  // Puts back the line removed last.
  removed: CartItem | null
  undoRemove: () => void
  clear: () => void
  refresh: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

const parse = (raw: string | null): CartItem[] => {
  try {
    const saved = JSON.parse(raw ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    // Unreadable storage: start with an empty cart.
    return []
  }
}

// Cart lives in localStorage per store; the server re-prices everything at checkout.
export function CartProvider({ storeSlug, children }: { storeSlug: string; children: React.ReactNode }) {
  const storageKey = `cart:${storeSlug}`
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [notices, setNotices] = useState<string[]>([])
  const [removed, setRemoved] = useState<CartItem | null>(null)
  const latest = useRef(items)

  useEffect(() => {
    latest.current = items
  }, [items])

  // Checks prices and stock with the server. A failed check leaves the cart as it was.
  const refresh = useCallback(async () => {
    const ids = latest.current.map((item) => item.productId)
    if (!ids.length) return
    const snapshot = await readCart(ids).catch(() => null)
    if (!snapshot) return
    // Lines added while the request was running were not part of it.
    const asked = new Set(ids)
    const result = reconcileCart(latest.current.filter((item) => asked.has(item.productId)), snapshot)
    const byKey = new Map(result.items.map((item) => [cartKey(item), item]))
    setItems((current) => current.map((item) => byKey.get(cartKey(item)) ?? item))
    if (result.notices.length) setNotices(result.notices)
  }, [])

  useEffect(() => {
    let saved: CartItem[] = []
    try {
      saved = parse(localStorage.getItem(storageKey))
    } catch {
      // Storage blocked: the cart works for this visit only.
    }
    latest.current = saved
    setItems(saved)
    setReady(true)
    void refresh()

    // Another tab changed the cart.
    const onStorage = (event: StorageEvent) => event.key === storageKey && setItems(parse(event.newValue))
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [storageKey, refresh])

  useEffect(() => {
    if (!ready) return
    try {
      const value = JSON.stringify(items)
      if (localStorage.getItem(storageKey) !== value) localStorage.setItem(storageKey, value)
    } catch {
      // Storage full or blocked: cart still works for this visit.
    }
  }, [items, ready, storageKey])

  const add = useCallback((item: CartItem) => {
    setRemoved(null)
    setItems((current) => {
      const key = cartKey(item)
      const max = maxQuantity(current, item)
      const existing = current.find((line) => cartKey(line) === key)
      if (!existing) return max > 0 ? [...current, { ...item, quantity: Math.min(max, item.quantity) }] : current
      return current.map((line) =>
        cartKey(line) === key ? { ...line, ...item, quantity: Math.max(1, Math.min(max, line.quantity + item.quantity)) } : line,
      )
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      current.map((line) =>
        cartKey(line) === key ? { ...line, quantity: Math.max(1, Math.min(maxQuantity(current, line) || 1, MAX_QTY, quantity)) } : line,
      ),
    )
  }, [])

  const remove = useCallback((key: string) => {
    setRemoved(latest.current.find((line) => cartKey(line) === key) ?? null)
    setItems((current) => current.filter((line) => cartKey(line) !== key))
  }, [])

  const undoRemove = useCallback(() => {
    if (!removed) return
    setItems((current) => (current.some((line) => cartKey(line) === cartKey(removed)) ? current : [...current, removed]))
    setRemoved(null)
  }, [removed])

  const clear = useCallback(() => {
    setItems([])
    setRemoved(null)
    setNotices([])
  }, [])

  const open = useCallback(() => {
    setIsOpen(true)
    void refresh()
  }, [refresh])

  const close = useCallback(() => {
    setIsOpen(false)
    setNotices([])
    setRemoved(null)
  }, [])

  const value = useMemo(() => {
    const sellable = items.filter((line) => !line.unavailable)
    return {
      items,
      ready,
      notices,
      removed,
      isOpen,
      hasUnavailable: sellable.length < items.length,
      count: sellable.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: sellable.reduce((sum, line) => sum + line.price * line.quantity, 0),
      open,
      close,
      add,
      setQuantity,
      remove,
      undoRemove,
      clear,
      refresh,
    }
  }, [items, ready, notices, removed, isOpen, open, close, add, setQuantity, remove, undoRemove, clear, refresh])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
