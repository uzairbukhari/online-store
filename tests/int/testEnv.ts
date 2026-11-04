export const TEST_DB_PORT = 54329

const localDbUrl = `postgres://postgres:postgres@127.0.0.1:${TEST_DB_PORT}/postgres?sslmode=disable`

// Local-only values. Object storage gets dummy credentials and uploads go to local disk.
export const testEnv = {
  LOCAL_MEDIA: 'true',
  DEFAULT_TENANT_SLUG: '',
  DATABASE_URL: localDbUrl,
  DATABASE_URL_UNPOOLED: localDbUrl,
  NEON_BRANCH: 'local-test',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_ENDPOINT_URL_S3: 'http://127.0.0.1:1',
  AWS_REGION: 'us-east-1',
  PAYLOAD_SECRET: 'local-test-secret',
  // 32 bytes as hex, for encrypting per-store payment keys in tests.
  PAYMENTS_ENCRYPTION_KEY: '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff',
}
