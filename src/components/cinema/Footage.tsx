'use client'

import { useInView, useReducedMotionConfig } from 'motion/react'
import * as m from 'motion/react-m'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

export type Shot = { url: string; position: string }

const HOLD = 4200 // how long each photo stays

// Photos that behave like film: a slow push in and, when there are several, a cut from one to the next.
// The first photo is in the page from the start; the others load once this is on screen.
export function Footage({ shots, alt = '', priority = false }: { shots: Shot[]; alt?: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const playing = useInView(box, { amount: 0.2 })
  const still = useReducedMotionConfig()
  const [seen, setSeen] = useState(false)
  const [at, setAt] = useState(0)
  const moving = playing && !still

  useEffect(() => {
    if (!moving) return
    setSeen(true)
    if (shots.length < 2) return
    const timer = setInterval(() => setAt((now) => (now + 1) % shots.length), HOLD)
    return () => clearInterval(timer)
  }, [moving, shots.length])

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <m.div
        className="absolute inset-0"
        animate={{ scale: moving ? 1.08 : 1 }}
        transition={moving ? { duration: 14, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' } : { duration: 0.6 }}
      >
        {shots.map((shot, index) =>
          index === 0 || seen ? (
            <m.div key={shot.url} className="absolute inset-0" initial={false} animate={{ opacity: index === 0 || index === at ? 1 : 0 }} transition={{ duration: 0.9 }}>
              <Image src={shot.url} alt={index === 0 ? alt : ''} fill priority={priority && index === 0} sizes="100vw" className="object-cover" style={{ objectPosition: shot.position }} />
            </m.div>
          ) : null,
        )}
      </m.div>
    </div>
  )
}
