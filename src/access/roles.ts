import type { Access, PayloadRequest } from 'payload'

// req.user can be a store user or an MCP API key document; only users carry roles.
export const isSuperAdminUser = (user: unknown): boolean =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'roles' in user &&
      Array.isArray(user.roles) &&
      user.roles.includes('super-admin'),
  )

export const isSuperAdmin = ({ req }: { req: PayloadRequest }): boolean => isSuperAdminUser(req.user)

export const isLoggedIn: Access = ({ req }) => Boolean(req.user)

export const superAdminOnly: Access = ({ req }) => isSuperAdminUser(req.user)
