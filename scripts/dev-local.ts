// Local development without Neon: Postgres runs in-process (PGlite, persisted in
// .pglite/) and uploads are stored on disk in /media.
//   npm run dev:local           start the store on http://localhost:3000
//   npm run dev:local -- --seed also create the demo stores first
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { spawn } from 'child_process'

const PORT = 54330
const url = `postgres://postgres:postgres@127.0.0.1:${PORT}/postgres?sslmode=disable`

const env = {
  ...process.env,
  DATABASE_URL: url,
  DATABASE_URL_UNPOOLED: url,
  LOCAL_MEDIA: 'true',
  DEFAULT_TENANT_SLUG: process.env.DEFAULT_TENANT_SLUG ?? 'dresses',
  NODE_OPTIONS: '--no-deprecation',
}

const run = (command: string, args: string[]) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: 'inherit', shell: true })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}`))))
  })

const db = await PGlite.create('./.pglite')
const server = new PGLiteSocketServer({ db, port: PORT, host: '127.0.0.1', maxConnections: 20 })
await server.start()
console.log(`Local Postgres (PGlite) on ${url}`)

const shutdown = async () => {
  await server.stop()
  await db.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

await run('npx', ['payload', 'migrate'])
if (process.argv.includes('--seed')) await run('npx', ['payload', 'run', 'scripts/seed.ts'])
await run('npx', ['next', 'dev'])
