'use client'

import { useMotionValueEvent, useScroll } from 'motion/react'
import * as m from 'motion/react-m'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { Footage, type Shot } from './Footage'

export type ReelItem = { id: number; href: string; title: string; meta: string[]; shots: Shot[] }

// Full-screen pieces that slide over one another. One title stays in the middle of the screen and changes
// the moment the next photo reaches it.
export function Reel({ label, items }: { label: string; items: ReelItem[] }) {
  const reel = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: reel, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (progress) => setActive(Math.round(progress * (items.length - 1))))
  const current = items[active] ?? items[0]

  return (
    <section ref={reel} aria-label={label} data-photo className="reel">
      <div aria-hidden className="reel-track">
        <div className="reel-title">
          <m.div key={current.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <p className="cinema-h2">{current.title}</p>
            <Meta items={current.meta} />
          </m.div>
        </div>
      </div>
      {items.map((item) => (
        <Link key={item.id} href={item.href} className="reel-panel">
          <Footage shots={item.shots} />
          <span aria-hidden className="reel-shade" />
          <span className="sr-only">
            {item.title}, {item.meta.join(', ')}
          </span>
        </Link>
      ))}
    </section>
  )
}

function Meta({ items }: { items: string[] }) {
  return (
    <p className="reel-meta num">
      {items.map((item, index) => (
        <span key={item}>
          {index > 0 && <span className="px-1.5 opacity-60">·</span>}
          {item}
        </span>
      ))}
    </p>
  )
}
