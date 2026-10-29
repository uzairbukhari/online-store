import type { Payload } from 'payload'
import { describe, it, beforeAll, expect } from 'vitest'

import { getTestPayload } from './helpers'

let payload: Payload

describe('API', () => {
  beforeAll(async () => {
    payload = await getTestPayload()
  })

  it('creates and reads users', async () => {
    await payload.create({
      collection: 'users',
      data: { email: 'tester@example.com', password: 'local-test-password' },
    })

    const users = await payload.find({ collection: 'users', where: { email: { equals: 'tester@example.com' } } })

    expect(users.totalDocs).toBe(1)
  })
})
