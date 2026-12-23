'use client'

import { useEffect, useRef } from 'react'

import type Lenis from 'lenis'

// Eased mouse-wheel scrolling. Touch screens, keyboards and shoppers who prefer reduced motion keep the
// browser's own scrolling.
export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null)

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let gone = false
    void import('lenis').then(({ default: Scroller }) => {
      if (gone) return
      lenis.current = new Scroller({
        autoRaf: true,
        lerp: 0.12,
        // Drawers and other boxes that scroll by themselves are left alone.
        allowNestedScroll: true,
        prevent: (node) => Boolean(node.closest('dialog')),
      })
    })
    // Leftover momentum must not carry over to the next page.
    const settle = () => {
      lenis.current?.stop()
      lenis.current?.start()
    }
    document.addEventListener('click', settle, true)
    window.addEventListener('popstate', settle)
    return () => {
      gone = true
      document.removeEventListener('click', settle, true)
      window.removeEventListener('popstate', settle)
      lenis.current?.destroy()
      lenis.current = null
    }
  }, [])

  return null
}
