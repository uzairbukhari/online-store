// Tests run against a local in-memory Postgres only. Fail fast if a hosted URL leaks in.
if (/neon\.tech/.test(process.env.DATABASE_URL ?? '')) {
  throw new Error('Refusing to run tests against Neon: DATABASE_URL must point to the local test database')
}
