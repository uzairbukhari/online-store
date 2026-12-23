'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

// Thin bar at the top while the next page loads. Starts on any same-site link click and
// stops once the address changes.
export function NavProgress() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const [active, setActive] = useState(false)

  useEffect(() => setActive(false), [pathname, search])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element).closest?.('a')
      if (!link?.href || link.target || link.hasAttribute('download')) return
      const url = new URL(link.href)
      if (url.origin !== location.origin) return
      if (url.pathname === location.pathname && url.search === location.search) return
      setActive(true)
      clearTimeout(timer)
      timer = setTimeout(() => setActive(false), 10_000)
    }
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      clearTimeout(timer)
    }
  }, [])

  return <div aria-hidden className="nav-progress" data-active={active} />
}
