import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

import { getStore } from '@/lib/store'

export const dynamic = 'force-dynamic'

// Each store domain gets its own robots.txt that points at its own sitemap.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get('host')
  const store = /^admin\./i.test(host ?? '') ? null : await getStore()
  const origin = host ? `${/(^|\.)localhost(:|$)|^127\./.test(host) ? 'http' : 'https'}://${host}` : undefined
  return {
    rules: store
      ? { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/cart', '/checkout', '/order/'] }
      : { userAgent: '*', disallow: '/' },
    sitemap: store && origin ? `${origin}/sitemap.xml` : undefined,
  }
}
