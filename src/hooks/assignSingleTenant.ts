import type { CollectionBeforeValidateHook } from 'payload'

// Documents created over MCP or the REST API carry no tenant cookie. When the
// user belongs to exactly one store, put the document in that store.
export const assignSingleTenant: CollectionBeforeValidateHook = ({ data, operation, req }) => {
  if (operation !== 'create' || !data || data.tenant || !req.user) return data

  const tenants = (req.user as { tenants?: { tenant: number | { id: number } }[] }).tenants ?? []
  if (tenants.length === 1) {
    const { tenant } = tenants[0]
    data.tenant = typeof tenant === 'object' ? tenant.id : tenant
  }

  return data
}
