// Uploads the Worker's runtime secrets from .env.local to Cloudflare.
//   npm run cf:secrets
// Values are piped straight to `wrangler secret bulk` and never printed.
import { spawn } from 'child_process'

const KEYS = [
  'PAYLOAD_SECRET',
  'DATABASE_URL',
  'DATABASE_URL_UNPOOLED',
  'NEON_BRANCH',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_ENDPOINT_URL_S3',
  'AWS_REGION',
  'RESEND_API_KEY',
  'EMAIL_FROM',
  'EMAIL_FROM_NAME',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'CLOUDFLARE_AI_TOKEN',
  'PAYMENTS_ENCRYPTION_KEY',
]

const secrets = Object.fromEntries(KEYS.filter((key) => process.env[key]).map((key) => [key, process.env[key]]))
const missing = ['PAYLOAD_SECRET', 'DATABASE_URL', 'AWS_ACCESS_KEY_ID'].filter((key) => !secrets[key])
if (missing.length) {
  console.error(`Missing in .env.local: ${missing.join(', ')}`)
  process.exit(1)
}

console.log(`Uploading ${Object.keys(secrets).length} secrets: ${Object.keys(secrets).join(', ')}`)
const child = spawn('npx', ['wrangler', 'secret', 'bulk'], { stdio: ['pipe', 'inherit', 'inherit'], shell: true })
child.stdin.end(JSON.stringify(secrets))
child.on('exit', (code) => process.exit(code ?? 1))
