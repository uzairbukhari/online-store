import type { Payload } from 'payload'

import type { Tenant } from '@/payload-types'

export const normalizeHost = (host: string | null | undefined): string =>
  (host ?? '').trim().toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '')

// Host -> store. Order: exact domain match, then "<slug>.localhost" for local dev,
// then DEFAULT_TENANT_SLUG (useful for plain localhost or a preview URL).
export const resolveTenantByHost = async (
  payload: Payload,
  rawHost: string | null | undefined,
  defaultSlug = process.env.DEFAULT_TENANT_SLUG,
): Promise<Tenant | null> => {
  const host = normalizeHost(rawHost)

  // Fail closed: an ambiguous match serves no store rather than the wrong one.
  const find = async (where: Parameters<Payload['find']>[0]['where']) => {
    const { docs } = await payload.find({ collection: 'tenants', where, limit: 2, depth: 1 })
    return docs.length === 1 ? (docs[0] as Tenant) : null
  }

  if (host) {
    const byDomain = await find({
      or: [{ 'domains.domain': { equals: host } }, { 'domains.domain': { equals: `www.${host}` } }],
    })
    if (byDomain) return byDomain

    const localSlug = host.endsWith('.localhost') ? host.slice(0, -'.localhost'.length) : null
    if (localSlug) {
      const bySlug = await find({ slug: { equals: localSlug } })
      if (bySlug) return bySlug
    }
  }

  return defaultSlug ? find({ slug: { equals: defaultSlug } }) : null
}
