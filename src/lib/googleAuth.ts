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
// `tokenExpiration` (seconds) overrides the admin's usual session length, e.g. for the phone app.
export const createSessionToken = async (payload: Payload, email: string, tokenExpiration?: number): Promise<string | null> => {
  const baseConfig = payload.collections.users.config
  const collectionConfig = tokenExpiration
    ? ({ ...baseConfig, auth: { ...baseConfig.auth, tokenExpiration } } as typeof baseConfig)
    : baseConfig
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
  return token
}

export const createSessionCookie = async (payload: Payload, email: string): Promise<string | null> => {
  const token = await createSessionToken(payload, email)
  if (!token) return null
  const collectionConfig = payload.collections.users.config
  return generatePayloadCookie({
    collectionAuthConfig: collectionConfig.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  }) as string
}

// ---- Android app sign-in -------------------------------------------------------------------
// The app opens the normal Google sign-in in a browser tab with a hash of a secret it keeps
// (the challenge). The callback hands back a short-lived signed code instead of a cookie, and the
// app swaps code + secret for the session token. A stolen redirect is useless without the secret.

export const APP_REDIRECT = 'storeadmin://auth'
const APP_CODE_SECONDS = 120
const encoder = new TextEncoder()

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const hmac = async (secret: string, data: string) => {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return toBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data))))
}

// A challenge is the base64url SHA-256 of the app's secret: always 43 characters.
export const isAppChallenge = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)

export const sha256Base64Url = async (value: string) =>
  toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))))

export const createAppCode = async ({ email, challenge, secret }: { email: string; challenge: string; secret: string }) => {
  const body = toBase64Url(encoder.encode(JSON.stringify({ email, challenge, exp: Math.floor(Date.now() / 1000) + APP_CODE_SECONDS })))
  return `${body}.${await hmac(secret, body)}`
}

// Returns the email the code was issued for, or null when it is forged, expired or the secret does not match.
export const redeemAppCode = async ({ code, verifier, secret }: { code: string; verifier: string; secret: string }): Promise<string | null> => {
  const [body, signature] = code.split('.')
  if (!body || !signature || signature !== (await hmac(secret, body))) return null
  try {
    const part = body.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(body.length / 4) * 4, '=')
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), (c) => c.charCodeAt(0)))) as {
      email?: string
      challenge?: string
      exp?: number
    }
    if (!claims.email || typeof claims.exp !== 'number' || claims.exp * 1000 < Date.now()) return null
    return claims.challenge === (await sha256Base64Url(verifier)) ? claims.email : null
  } catch {
    return null
  }
}
