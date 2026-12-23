'use client'

import { useState } from 'react'

import { Icon } from '@/components/ui/Sheet'

export function CopyNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the number is still on screen to select by hand.
    }
  }
  return (
    <button type="button" onClick={copy} className="num inline-flex min-h-8 items-center gap-2 font-semibold" aria-label={copied ? 'Order number copied' : `Copy order number ${value}`}>
      {value}
      <Icon name={copied ? 'check' : 'copy'} size={15} className="text-muted print:hidden" />
    </button>
  )
}
