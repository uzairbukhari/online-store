import type { Payload } from 'payload'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

const { createSessionCookie, createSessionToken, exchangeCodeForEmail } = await import('@/lib/googleAuth')
import { getTestPayload, unique } from './helpers'

const idToken = (claims: Record<string, unknown>) =>
  `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.sig`

describe('Google sign-in', () => {
  let payload: Payload
  let email: string

  beforeAll(async () => {
    payload = await getTestPayload()
    email = `${unique('admin')}@example.com`
    await payload.create({ collection: 'users', data: { email, password: 'test-password-123' } })
    process.env.GOOGLE_CLIENT_ID = 'client-123'
    process.env.GOOGLE_CLIENT_SECRET = 'secret'
  })

  afterEach(() => vi.unstubAllGlobals())

  it('creates a real Payload session for an existing user', async () => {
    const cookie = await createSessionCookie(payload, email)
    expect(cookie).toMatch(/^payload-token=/)
    const token = cookie!.split(';')[0].slice('payload-token='.length)
    const { user } = await payload.auth({ headers: new Headers({ authorization: `JWT ${token}` }) })
    expect(user && 'email' in user ? user.email : null).toBe(email)
  })

  it('can give the phone app a longer session than the web admin', async () => {
    const decode = (token: string) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { iat: number; exp: number }
    const web = decode((await createSessionToken(payload, email))!)
    const phoneToken = (await createSessionToken(payload, email, 60 * 60 * 24 * 30))!
    const phone = decode(phoneToken)
    expect(phone.exp - phone.iat).toBe(60 * 60 * 24 * 30)
    expect(web.exp - web.iat).toBeLessThan(60 * 60 * 24)
    const { user } = await payload.auth({ headers: new Headers({ authorization: `JWT ${phoneToken}` }) })
    expect(user && 'email' in user ? user.email : null).toBe(email)
  })

  it('refuses emails without an account', async () => {
    expect(await createSessionCookie(payload, 'stranger@example.com')).toBeNull()
  })

  const stubToken = (claims: Record<string, unknown>) =>
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ id_token: idToken(claims) })))
  const request = new Request('https://shop.example/next/auth/google/callback?code=c')
  const good = { iss: 'https://accounts.google.com', aud: 'client-123', exp: Date.now() / 1000 + 60, email_verified: true }

  it('accepts Workspace and Gmail accounts', async () => {
    stubToken({ ...good, email: 'Admin@Example.com', hd: 'example.com' })
    expect(await exchangeCodeForEmail({ code: 'c', request })).toBe('admin@example.com')
    stubToken({ ...good, email: 'someone@gmail.com' })
    expect(await exchangeCodeForEmail({ code: 'c', request })).toBe('someone@gmail.com')
  })

  it('rejects outside addresses Google does not own', async () => {
    stubToken({ ...good, email: 'admin@example.com' })
    expect(await exchangeCodeForEmail({ code: 'c', request })).toBeNull()
    stubToken({ ...good, email: 'admin@example.com', hd: 'other.com' })
    expect(await exchangeCodeForEmail({ code: 'c', request })).toBeNull()
  })

  it.each([
    ['another app', { aud: 'other-client' }],
    ['an unverified email', { email_verified: false }],
    ['an expired token', { exp: Date.now() / 1000 - 60 }],
    ['a foreign issuer', { iss: 'https://evil.example' }],
  ])('rejects a token for %s', async (_, override) => {
    stubToken({ ...good, email: 'admin@example.com', hd: 'example.com', ...override })
    expect(await exchangeCodeForEmail({ code: 'c', request })).toBeNull()
  })
})
