'use client'

import { useState } from 'react'

import { Icon } from '../ui/Sheet'

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = window.location.origin + window.location.pathname
    try {
      if (navigator.share) return await navigator.share({ title, url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // The shopper closed the share menu.
    }
  }
  return (
    <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 text-sm text-muted transition hover:text-fg">
      <Icon name={copied ? 'check' : 'share'} size={17} />
      <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  )
}
