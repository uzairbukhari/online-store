import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { GOOGLE_STATE_COOKIE, CALLBACK_PATH, googleAuthConfig, googleAuthorizeUrl, isAppChallenge, redirectUri } from '@/lib/googleAuth'
import { safePath } from '@/lib/social'

// "Sign in with Google" on the admin login page starts here.
export async function GET(request: Request) {
  const config = googleAuthConfig()
  if (!config) return new Response('Google sign-in is not configured.', { status: 404 })

  // Only return to admin pages after signing in.
  const next = safePath(new URL(request.url).searchParams.get('redirect'))
  const returnTo = next?.startsWith('/admin') ? next : '/admin'

  // The Android app passes the hash of its secret so the callback can return a code to the app.
  const app = new URL(request.url).searchParams.get('app')

  const state = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
  ;(await cookies()).set(GOOGLE_STATE_COOKIE, JSON.stringify({ state, returnTo, ...(isAppChallenge(app) ? { app } : {}) }), {
    httpOnly: true,
    secure: new URL(request.url).protocol === 'https:',
    sameSite: 'lax',
    path: CALLBACK_PATH,
    maxAge: 600,
  })
  redirect(googleAuthorizeUrl({ clientId: config.clientId, redirect: redirectUri(request), state }))
}
