import { getPayload, type Payload } from 'payload'

import config from '@/payload.config'
import { migrations } from '@/migrations'

// Payload connected to the local in-memory test database, with migrations applied.
export const getTestPayload = async (): Promise<Payload> => {
  const payload = await getPayload({ config: await config })
  await payload.db.migrate({ migrations: migrations as never })

  // The first user becomes super admin; create it up front so test users keep the roles they ask for.
  if ((await payload.count({ collection: 'users' })).totalDocs === 0) {
    await payload.create({ collection: 'users', data: { email: 'owner@example.com', password: 'local-test-password' } })
  }
  return payload
}

let counter = 0
export const unique = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++counter}`
