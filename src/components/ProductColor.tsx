'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

type ColorState = { color: string | null; setColor: (color: string) => void }

const ColorContext = createContext<ColorState>({ color: null, setColor: () => {} })

// Shares the chosen color between the gallery and the add-to-cart picker.
export function ProductColorProvider({ initial, children }: { initial: string | null; children: ReactNode }) {
  const [color, setColor] = useState(initial)
  return <ColorContext.Provider value={{ color, setColor }}>{children}</ColorContext.Provider>
}

export const useProductColor = () => useContext(ColorContext)
