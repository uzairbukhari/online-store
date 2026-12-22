'use client'

import { useEffect } from 'react'

// Opens the print dialog as soon as the slips (and any logo) are on screen.
export function PrintButton() {
  useEffect(() => {
    const print = () => window.print()
    if (document.readyState === 'complete') {
      const timer = setTimeout(print, 300)
      return () => clearTimeout(timer)
    }
    window.addEventListener('load', print, { once: true })
    return () => window.removeEventListener('load', print)
  }, [])

  return (
    <button type="button" className="counter-btn counter-btn--primary" onClick={() => window.print()}>
      Print
    </button>
  )
}
