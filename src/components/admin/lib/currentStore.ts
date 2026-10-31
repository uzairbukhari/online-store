import type { Payload } from 'payload'
import { getTenantFromCookie } from '@payloadcms/plugin-multi-tenant/utilities'

import { isSuperAdminUser } from '@/access/roles'
import { canEditStore } from '@/lib/tenant'
import type { Tenant, User } from '@/payload-types'

// The store the admin is looking at: the one picked in the tenant selector, else the user's
// only store. Null for a super admin with no store picked, which means "all stores".
export const currentStore = async (payload: Payload, user: User, headers: Headers): Promise<Tenant | null> => {
  const picked = getTenantFromCookie(headers, payload.db.defaultIDType)
  const id = picked !== null && canEditStore(user, Number(picked)) ? Number(picked) : null

  if (id !== null) {
    return (await payload.findByID({ collection: 'tenants', id, depth: 0, user, overrideAccess: false }).catch(
      () => null,
    )) as Tenant | null
  }
  if (isSuperAdminUser(user)) return null

  const { docs } = await payload.find({ collection: 'tenants', depth: 0, limit: 1, user, overrideAccess: false })
  return (docs[0] as Tenant | undefined) ?? null
}
