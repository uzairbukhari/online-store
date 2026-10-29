'use client'

import { createContext, useContext } from 'react'

import { formatMoney } from '@/lib/money'

export type StoreInfo = {
  name: string
  slug: string
  currency: string
  locale: string
  shippingFee: number
  codFee: number
  freeShippingThreshold: number | null
}

const StoreContext = createContext<StoreInfo | null>(null)

export const StoreProvider = ({ store, children }: { store: StoreInfo; children: React.ReactNode }) => (
  <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
)

export const useStore = () => {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return { ...store, money: (amount: number) => formatMoney(amount, store.currency, store.locale) }
}
