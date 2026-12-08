import { cookies } from 'next/headers'

import { APP_REDIRECT, createAppCode, createSessionCookie, exchangeCodeForEmail, GOOGLE_STATE_COOKIE, isAppChallenge } from '@/lib/googleAuth'
import { getPayloadClient } from '@/lib/store'

const back = (request: Request, path: string, setCookie?: string) => {
  const headers = new Headers({ location: new URL(path, request.url).toString() })
  if (setCookie) headers.append('set-cookie', setCookie)
  return new Response(null, { status: 303, headers })
}

// Google sends the browser back here with a one-time code.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const jar = await cookies()
  const raw = jar.get(GOOGLE_STATE_COOKIE)?.value
  jar.delete({ name: GOOGLE_STATE_COOKIE, path: '/next/auth/google/callback' })

  let saved: { state?: string; returnTo?: string; app?: string } = {}
  try {
    saved = raw ? JSON.parse(raw) : {}
  } catch {}

  const code = params.get('code')
  // The state ties this response to the sign-in this browser started (CSRF protection).
  if (!code || !saved.state || params.get('state') !== saved.state) return back(request, '/admin/login?google=failed')

  const email = await exchangeCodeForEmail({ code, request })
  if (!email) return back(request, '/admin/login?google=failed')

  // Android app sign-in: hand the app a short-lived code instead of a browser cookie.
  if (isAppChallenge(saved.app)) {
    const payload = await getPayloadClient()
    const known = await payload.count({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })
    if (!known.totalDocs) return back(request, `${APP_REDIRECT}?error=no-account`)
    const code = await createAppCode({ email, challenge: saved.app, secret: payload.secret })
    return back(request, `${APP_REDIRECT}?code=${encodeURIComponent(code)}`)
  }

  const cookie = await createSessionCookie(await getPayloadClient(), email)
  if (!cookie) return back(request, '/admin/login?google=no-account')

  return back(request, saved.returnTo?.startsWith('/admin') ? saved.returnTo : '/admin', cookie)
}
