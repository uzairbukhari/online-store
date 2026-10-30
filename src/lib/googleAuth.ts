import 'server-only'

import { createLocalReq, getFieldsToSign, jwtSign, type Payload } from 'payload'
import { addSessionToUser, generatePayloadCookie } from 'payload/shared'

// Google sign-in for the admin panel. Password sign-in cannot run on Cloudflare Workers
// (password hashing exceeds the Workers limit), so the live site signs admins in with Google.
// Only existing accounts can sign in: the Google email must match a user created from the
// admin on your own machine. Nobody can sign up through Google.

export const GOOGLE_STATE_COOKIE = 'google-oauth'
export const CALLBACK_PATH = '/next/auth/google/callback'

export const googleAuthConfig = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

export const isGoogleAuthEnabled = () => Boolean(googleAuthConfig())

export const redirectUri = (request: Request) => `${new URL(request.url).origin}${CALLBACK_PATH}`

export const googleAuthorizeUrl = ({ clientId, redirect, state }: { clientId: string; redirect: string; state: string }) => {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect,
    response_type: 'code',
    scope: 'openid email',
    state,
    prompt: 'select_account',
  }).toString()
  return url.toString()
}

type IdTokenClaims = { iss?: string; aud?: string; exp?: number; email?: string; email_verified?: boolean; hd?: string }

const decodeJwtPayload = (token: string): IdTokenClaims => {
  const part = token.split('.')[1] ?? ''
  const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='))
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(json, (c) => c.charCodeAt(0))))
}

// Swaps the one-time code for the signed-in Google email. The ID token comes straight from
// Google's token endpoint over TLS, so its claims can be trusted without checking the signature
// (OpenID Connect Core 3.1.3.7), but issuer, audience, expiry and verification are still checked.
export const exchangeCodeForEmail = async ({ code, request }: { code: string; request: Request }): Promise<string | null> => {
  const config = googleAuthConfig()
  if (!config) return null
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirectUri(request),
      grant_type: 'authorization_code',
    }),
  })
  if (!response.ok) return null
  const { id_token: idToken } = (await response.json()) as { id_token?: string }
  if (!idToken) return null

  const claims = decodeJwtPayload(idToken)
  const validIssuer = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com'
  const fresh = typeof claims.exp === 'number' && claims.exp * 1000 > Date.now()
  if (!validIssuer || claims.aud !== config.clientId || !fresh || claims.email_verified !== true || !claims.email) return null
  const email = claims.email.toLowerCase()
  // Google only owns the address for Gmail and Google Workspace domains (hd = the email's domain).
  // A personal Google account registered with some other address cannot prove that address.
  const domain = email.split('@')[1]
  const authoritative = domain === 'gmail.com' || (typeof claims.hd === 'string' && claims.hd.toLowerCase() === domain)
  return authoritative ? email : null
}

// Starts a normal Payload session for the user, exactly like a password login would,
// so the admin's logout, token refresh and session list keep working.
export const createSessionCookie = async (payload: Payload, email: string): Promise<string | null> => {
  const collectionConfig = payload.collections.users.config
  const req = await createLocalReq({}, payload)
  const user = await payload.db.findOne<{ id: number; lockUntil?: string | null }>({
    collection: 'users',
    where: { email: { equals: email } },
    req,
  })
  if (!user) return null
  if (user.lockUntil && new Date(user.lockUntil) > new Date()) return null

  const { sid } = await addSessionToUser({ collectionConfig, payload, req, user: user as never })
  const fieldsToSign = getFieldsToSign({ collectionConfig, email, user: user as never, ...(sid ? { sid } : {}) })
  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })
  return generatePayloadCookie({
    collectionAuthConfig: collectionConfig.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  }) as string
}
