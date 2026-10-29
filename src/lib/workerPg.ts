import pg from 'pg'

// Cloudflare Workers forbid reusing a socket opened during one request in a later request,
// so a long-lived pg.Pool breaks ("This socket has been closed", hung requests).
// This Pool opens a throwaway pool per operation and closes it afterwards. That is cheap
// because Hyperdrive does the real connection pooling.
// See https://github.com/payloadcms/payload/issues/17335
// Cloudflare closes sockets when the request ends; pg then emits 'error' on idle clients.
// Those connections are already done with, so the error is expected and ignored.
const throwawayPool = (config: pg.PoolConfig) => {
  const pool = new pg.Pool(config)
  pool.on('error', () => {})
  pool.on('connect', (client) => client.on('error', () => {}))
  return pool
}

class PerOperationPool extends pg.Pool {
  private readonly poolConfig: pg.PoolConfig
  private probed = false

  constructor(options: pg.PoolConfig = {}) {
    super(options)
    this.poolConfig = options
  }

  override async connect(): Promise<pg.PoolClient> {
    const pool = throwawayPool(this.poolConfig)
    const client = await pool.connect()

    // Payload's first connect() is a connectivity probe that never releases its client.
    if (!this.probed) {
      this.probed = true
      client.release()
      await pool.end().catch(() => {})
      return { prependListener: () => client } as unknown as pg.PoolClient
    }

    const release = client.release.bind(client)
    client.release = (error?: Error | boolean) => {
      try {
        release(error)
      } finally {
        pool.end().catch(() => {})
      }
    }
    return client
  }

  // @ts-expect-error pg.Pool overloads query(); drizzle only uses the promise form
  override async query(...args: Parameters<pg.Pool['query']>) {
    const pool = throwawayPool(this.poolConfig)
    try {
      return await pool.query(...args)
    } finally {
      pool.end().catch(() => {})
    }
  }

  override async end(): Promise<void> {}
}

export const workerPg = { ...pg, Pool: PerOperationPool } as unknown as typeof pg
