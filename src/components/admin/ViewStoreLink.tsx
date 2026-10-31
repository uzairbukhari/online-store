'use client'

import { useTenantSelection } from '@payloadcms/plugin-multi-tenant/client'
import { useEffect, useState } from 'react'

// "View store" at the top of the nav, for the store picked in the tenant selector.
export function ViewStoreLink() {
  const { selectedTenantID, options } = useTenantSelection()
  const id = selectedTenantID ?? (options.length === 1 ? options[0].value : undefined)
  const [slug, setSlug] = useState<string | null>(null)

  useEffect(() => {
    if (id === undefined) return setSlug(null)
    let live = true
    fetch(`/api/tenants/${id}?depth=0&select[slug]=true`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((tenant) => live && setSlug(tenant?.slug ?? null))
      .catch(() => live && setSlug(null))
    return () => {
      live = false
    }
  }, [id])

  if (!slug) return null
  return (
    <a
      className="counter-store-link"
      href={`/next/preview?store=${encodeURIComponent(slug)}&path=/`}
      target="_blank"
      rel="noopener"
    >
      <span>View store</span>
      <span aria-hidden>↗</span>
    </a>
  )
}
