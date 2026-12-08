import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

const { createAppCode, isAppChallenge, redeemAppCode, sha256Base64Url } = await import('@/lib/googleAuth')

const secret = 'test-secret'
const verifier = 'a'.repeat(43)

describe('Android app sign-in code', () => {
  it('is redeemed once the app proves it holds the secret', async () => {
    const challenge = await sha256Base64Url(verifier)
    expect(isAppChallenge(challenge)).toBe(true)
    const code = await createAppCode({ email: 'admin@example.com', challenge, secret })
    expect(await redeemAppCode({ code, verifier, secret })).toBe('admin@example.com')
  })

  it('refuses a different verifier, a forged code and an expired code', async () => {
    const challenge = await sha256Base64Url(verifier)
    const code = await createAppCode({ email: 'admin@example.com', challenge, secret })
    expect(await redeemAppCode({ code, verifier: 'b'.repeat(43), secret })).toBeNull()
    expect(await redeemAppCode({ code, verifier, secret: 'other' })).toBeNull()
    expect(await redeemAppCode({ code: `${code}x`, verifier, secret })).toBeNull()

    vi.useFakeTimers()
    vi.setSystemTime(Date.now() + 3 * 60 * 1000)
    expect(await redeemAppCode({ code, verifier, secret })).toBeNull()
    vi.useRealTimers()
  })
})
