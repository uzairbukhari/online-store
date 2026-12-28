'use client'

import * as m from 'motion/react-m'
import type { ReactNode } from 'react'

type Props = { children: ReactNode; className?: string; delay?: number; rise?: boolean }

// Fades its content in the first time it is scrolled to.
export function Appear({ children, className, delay = 0, rise = false }: Props) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: rise ? 24 : 0 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay }}
    >
      {children}
    </m.div>
  )
}
