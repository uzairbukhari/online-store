'use client'

import { useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

const cache = new Map<string, Promise<string | null>>()

const fetchCurrency = (id: string) => {
  if (!cache.has(id)) {
    cache.set(
      id,
      fetch(`/api/tenants/${id}?depth=0&select[currency]=true`, { credentials: 'include' })
        .then((response) => (response.ok ? response.json() : null))
        .then((tenant) => tenant?.currency ?? null)
        .catch(() => null),
    )
  }
  return cache.get(id)!
}

// Currency of the store the open document belongs to.
export const useStoreCurrency = (): string | null => {
  const tenant = useFormFields(([fields]) => fields.tenant?.value)
  const id = tenant && typeof tenant === 'object' && 'id' in tenant ? String(tenant.id) : tenant ? String(tenant) : null
  const [currency, setCurrency] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return setCurrency(null)
    let live = true
    fetchCurrency(id).then((value) => live && setCurrency(value))
    return () => {
      live = false
    }
  }, [id])

  return currency
}
