'use client'

import { useScroll, useTransform } from 'motion/react'
import * as m from 'motion/react-m'

// A film editor's timeline ruler. It slides a little as the page scrolls.
export function Ruler({ flip = false }: { flip?: boolean }) {
  const { scrollY } = useScroll()
  const backgroundPositionX = useTransform(scrollY, (y) => `${(flip ? 1 : -1) * Math.round(y * 0.12)}px`)
  return <m.div aria-hidden className={`ruler ${flip ? 'ruler-flip' : ''}`} style={{ backgroundPositionX }} />
}
