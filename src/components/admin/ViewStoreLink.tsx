'use client'

import { useTenantSelection } from '@payloadcms/plugin-multi-tenant/client'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

type Store = { name: string; slug: string }

const getJSON = (url: string) =>
  fetch(url, { credentials: 'include' })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null)

// Top of the nav: the store being managed with a link to it, and a count of new orders
// on the Orders link (written as a data attribute that the nav styles show as a badge).
export function ViewStoreLink() {
  const { selectedTenantID, options } = useTenantSelection()
  const id = selectedTenantID ?? (options.length === 1 ? options[0].value : undefined)
  const pathname = usePathname()
  const [store, setStore] = useState<Store | null>(null)

  useEffect(() => {
    if (id === undefined) return setStore(null)
    let live = true
    getJSON(`/api/tenants/${id}?depth=0&select[slug]=true&select[name]=true`).then(
      (tenant) => live && setStore(tenant?.slug ? { name: tenant.name, slug: tenant.slug } : null),
    )
    return () => {
      live = false
    }
  }, [id])

  // Refreshed on every navigation, so confirming an order updates the badge.
  useEffect(() => {
    let live = true
    const scope = id !== undefined ? `&where[tenant][equals]=${id}` : ''
    getJSON(`/api/orders?where[status][equals]=pending${scope}&limit=0&depth=0`).then((result) => {
      const link = document.getElementById('nav-orders')
      if (!live || !link) return
      const count = Number(result?.totalDocs ?? 0)
      if (count > 0) link.setAttribute('data-count', count > 99 ? '99+' : String(count))
      else link.removeAttribute('data-count')
    })
    return () => {
      live = false
    }
  }, [id, pathname])

  if (!store) return null
  return (
    <a
      className="counter-store-card"
      href={`/next/preview?store=${encodeURIComponent(store.slug)}&path=/`}
      target="_blank"
      rel="noopener"
    >
      <span className="counter-store-card__avatar" aria-hidden>
        {store.name.charAt(0).toUpperCase()}
      </span>
      <span className="counter-store-card__text">
        <span className="counter-store-card__name">{store.name}</span>
        <span className="counter-store-card__hint">View store ↗</span>
      </span>
    </a>
  )
}
