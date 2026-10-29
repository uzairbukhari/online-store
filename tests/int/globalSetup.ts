import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'

import { TEST_DB_PORT } from './testEnv'

// In-memory Postgres (PGlite) exposed on a local port, so integration tests
// never touch Neon or any hosted service.
export default async function setup() {
  const db = await PGlite.create()
  const server = new PGLiteSocketServer({
    db,
    port: TEST_DB_PORT,
    host: '127.0.0.1',
    maxConnections: 10,
  })
  await server.start()

  return async () => {
    await server.stop()
    await db.close()
  }
}
