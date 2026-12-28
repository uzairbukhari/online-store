'use client'

import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'

// Everything Framer Motion draws in the Cinema look sits inside this. Movement stops for shoppers who ask
// for less of it, and for stores that switched motion off.
export function CinemaMotion({ still, children }: { still: boolean; children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={still ? 'always' : 'user'}>{children}</MotionConfig>
    </LazyMotion>
  )
}
