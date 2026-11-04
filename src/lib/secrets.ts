// Encrypts per-store payment credentials before they reach the database.
// AES-256-GCM through Web Crypto, so the same code runs on Node and Cloudflare Workers.
// Stored form: "v1:<iv>:<ciphertext>", both base64.

const VERSION = 'v1'

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0))

const importKey = async (usage: 'encrypt' | 'decrypt') => {
  const hex = process.env.PAYMENTS_ENCRYPTION_KEY ?? ''
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error('PAYMENTS_ENCRYPTION_KEY must be 64 hex characters (32 random bytes)')
  }
  const raw = Uint8Array.from(hex.match(/../g)!.map((pair) => parseInt(pair, 16)))
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [usage])
}

export const encryptSecret = async (plain: string): Promise<string> => {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await importKey('encrypt')
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)))
  return `${VERSION}:${toBase64(iv)}:${toBase64(cipher)}`
}

export const decryptSecret = async (stored: string): Promise<string> => {
  const [version, iv, cipher] = stored.split(':')
  if (version !== VERSION || !iv || !cipher) throw new Error('Unrecognised secret format')
  const key = await importKey('decrypt')
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(iv) }, key, fromBase64(cipher))
  return new TextDecoder().decode(plain)
}

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

const hmacKey = (secret: string, usage: 'sign' | 'verify') =>
  crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage])

export const hmacSha256Hex = async (secret: string, body: string) =>
  hex(await crypto.subtle.sign('HMAC', await hmacKey(secret, 'sign'), new TextEncoder().encode(body)))

// Constant-time check of a hex HMAC-SHA256 signature.
export const verifyHmacSha256Hex = async (secret: string, body: string, signature: string | null) => {
  if (!signature || !/^[0-9a-fA-F]{64}$/.test(signature)) return false
  const bytes = Uint8Array.from(signature.match(/../g)!.map((pair) => parseInt(pair, 16)))
  return crypto.subtle.verify('HMAC', await hmacKey(secret, 'verify'), bytes, new TextEncoder().encode(body))
}

export const randomHex = (byteLength: number) =>
  [...crypto.getRandomValues(new Uint8Array(byteLength))].map((byte) => byte.toString(16).padStart(2, '0')).join('')
