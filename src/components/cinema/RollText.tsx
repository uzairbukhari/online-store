'use client'

import * as m from 'motion/react-m'

const EASE = [0.2, 0.7, 0.2, 1] as const

// Each letter rolls up and is replaced by its twin from below while the pointer is over the word.
export function RollText({ children, className = '' }: { children: string; className?: string }) {
  return (
    <m.span className={`roll ${className}`} initial="rest" animate="rest" whileHover="roll">
      <span className="sr-only">{children}</span>
      {[...children].map((letter, index) => (
        <span key={index} aria-hidden className="roll-slot">
          <m.span
            className="roll-letter"
            data-letter={letter}
            variants={{ rest: { y: '0%' }, roll: { y: '-100%' } }}
            transition={{ duration: 0.35, ease: EASE, delay: Math.min(index * 0.02, 0.3) }}
          >
            {letter}
          </m.span>
        </span>
      ))}
    </m.span>
  )
}
