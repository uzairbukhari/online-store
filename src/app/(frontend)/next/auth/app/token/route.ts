import { createSessionToken, redeemAppCode } from '@/lib/googleAuth'
import { getPayloadClient } from '@/lib/store'

// The Android app swaps the one-time code from the Google sign-in, plus the secret it kept,
// for a normal Payload session token. It then sends `Authorization: JWT <token>` to /api.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: unknown; verifier?: unknown } | null
  if (typeof body?.code !== 'string' || typeof body.verifier !== 'string' || body.verifier.length < 32) {
    return Response.json({ error: 'Invalid request.' }, { status: 400 })
  }
  const payload = await getPayloadClient()
  const email = await redeemAppCode({ code: body.code, verifier: body.verifier, secret: payload.secret })
  const token = email ? await createSessionToken(payload, email) : null
  if (!token) return Response.json({ error: 'Sign-in expired. Try again.' }, { status: 401 })
  return Response.json({ token })
}
