import { describe, expect, it } from 'vitest'

import { workerPg } from '@/lib/workerPg'

describe('workerPg (per-operation pool used on Cloudflare)', () => {
  const pool = new workerPg.Pool({ connectionString: process.env.DATABASE_URL })

  it('answers the connectivity probe, queries and transactions', async () => {
    const probe = await pool.connect()
    expect(typeof probe.prependListener).toBe('function')

    const { rows } = await pool.query('select 1 + 1 as two')
    expect(rows[0].two).toBe(2)

    const client = await pool.connect()
    await client.query('begin')
    await client.query('create temp table t (n int) on commit drop')
    await client.query('insert into t values (7)')
    const inside = await client.query('select n from t')
    await client.query('commit')
    client.release()
    expect(inside.rows[0].n).toBe(7)
  })

  it('is still an instance of pg.Pool so drizzle treats it as a pool', async () => {
    const pg = (await import('pg')).default
    expect(pool).toBeInstanceOf(pg.Pool)
  })
})
