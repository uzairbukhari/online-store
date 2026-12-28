'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

// Lets the header sit see-through on full-screen photos and gives it the page color everywhere else.
export function HeaderTone() {
  const pathname = usePathname()

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.site-header')
    if (!header) return
    const under = new Set<Element>()
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) under.add(target)
          else under.delete(target)
        }
        header.dataset.solid = String(under.size === 0)
      },
      // Only the strip the header covers counts.
      { rootMargin: `0px 0px -${Math.max(0, window.innerHeight - header.offsetHeight)}px 0px` },
    )
    const photos = document.querySelectorAll('[data-photo]')
    photos.forEach((photo) => watch.observe(photo))
    if (!photos.length) header.dataset.solid = 'true'
    return () => {
      watch.disconnect()
      delete header.dataset.solid
    }
  }, [pathname])

  return null
}
