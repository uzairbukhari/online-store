'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Icon } from './Icon'
import { rememberedList } from './rememberedList'

// Back to the list exactly as it was left: same view, search and page.
export function BackToList() {
  const { collectionSlug } = useDocumentInfo()
  const [search, setSearch] = useState('')
  useEffect(() => {
    if (collectionSlug) setSearch(rememberedList(collectionSlug))
  }, [collectionSlug])

  if (!collectionSlug) return null
  return (
    <Link className="counter-back" href={`/admin/collections/${collectionSlug}${search}`}>
      <Icon name="left" size={14} />
      Back to {collectionSlug}
    </Link>
  )
}
