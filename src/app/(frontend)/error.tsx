'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function StoreError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="container-store py-20 sm:py-28">
      <h1 className="section-title">This page didn&apos;t load</h1>
      <p className="mt-4 max-w-md text-muted">Your cart is safe. Try again, or go back to the shop.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/products" className="btn-outline">
          Back to the shop
        </Link>
      </div>
      {error.digest && <p className="mt-8 text-sm text-muted">Reference: {error.digest}</p>}
    </div>
  )
}
