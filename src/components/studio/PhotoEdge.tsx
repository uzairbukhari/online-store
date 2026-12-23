'use client'

import { useEffect, useRef } from 'react'

// Sits at the bottom of the full-screen photo. Once it passes the header, the header drops its
// white-on-photo colors for the store's own.
export function PhotoEdge() {
  const edge = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.site-header')
    if (!edge.current || !header) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        header.dataset.past = String(entry.boundingClientRect.top < header.offsetHeight)
      },
      { rootMargin: `-${header.offsetHeight}px 0px 0px` },
    )
    watch.observe(edge.current)
    return () => {
      watch.disconnect()
      delete header.dataset.past
    }
  }, [])

  return <span ref={edge} aria-hidden className="absolute bottom-0 left-0 size-px" />
}
