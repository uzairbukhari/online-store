import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

import type { Tenant } from '@/payload-types'
import { decryptSecret, encryptSecret, randomHex } from './secrets'
import { isZiinaCurrency, registerWebhook, ZiinaError } from './ziina'

const fail = (message: string, path: string): never => {
  throw new ValidationError({ errors: [{ message, path }] })
}

export const ziinaWebhookUrl = (origin: string, tenantId: number) => `${origin}/next/ziina/webhook/${tenantId}`

// The store's Ziina API key, or null when card payments are not set up.
export const ziinaKeyFor = async (tenant: Tenant): Promise<string | null> => {
  const stored = tenant.ziinaApiKeyEncrypted
  return stored ? decryptSecret(stored) : null
}

export const ziinaReady = (tenant: Tenant) =>
  Boolean(tenant.ziinaEnabled && tenant.ziinaApiKeyEncrypted && isZiinaCurrency(tenant.currency))

// Runs when a store is saved. A pasted API key is encrypted, then registered with Ziina together
// with this store's webhook URL and a fresh signing secret. Registration doubles as a key check.
export const connectZiina: CollectionBeforeChangeHook<Tenant> = async ({ data, originalDoc, operation }) => {
  const input = typeof data.ziinaApiKeyInput === 'string' ? data.ziinaApiKeyInput.trim() : ''
  delete (data as Record<string, unknown>).ziinaApiKeyInput

  // Stored credentials only ever change through the key field below, whatever a client sends.
  data.ziinaApiKeyEncrypted = originalDoc?.ziinaApiKeyEncrypted ?? null
  data.ziinaWebhookSecret = originalDoc?.ziinaWebhookSecret ?? null
  data.ziinaKeyHint = originalDoc?.ziinaKeyHint ?? null

  if (input) {
    if (operation === 'create' || !originalDoc?.id) fail('Save the store first, then connect Ziina', 'ziinaApiKeyInput')
    const domain = (data.domains ?? originalDoc?.domains)?.[0]?.domain
    if (!domain) fail('Add a store domain first so Ziina knows where to send payment updates', 'ziinaApiKeyInput')

    const secret = randomHex(32)
    try {
      await registerWebhook(input, ziinaWebhookUrl(`https://${domain}`, originalDoc!.id), secret)
    } catch (error) {
      const reason =
        error instanceof ZiinaError ? error.message : 'Could not connect to Ziina'
      fail(`${reason}. Check the key was copied in full. If it keeps failing, ask Ziina support to confirm the key can create payments and webhooks.`, 'ziinaApiKeyInput')
    }
    data.ziinaApiKeyEncrypted = await encryptSecret(input)
    data.ziinaWebhookSecret = await encryptSecret(secret)
    data.ziinaKeyHint = `ends in ${input.slice(-4)}`
  }

  const enabled = data.ziinaEnabled ?? originalDoc?.ziinaEnabled
  if (enabled) {
    if (!data.ziinaApiKeyEncrypted) fail('Paste a Ziina API key before turning on card payments', 'ziinaEnabled')
    if (!isZiinaCurrency(data.currency ?? originalDoc?.currency)) {
      fail('Ziina card payments are only available for AED stores', 'ziinaEnabled')
    }
  }
  return data
}

// Reads the webhook secret saved by connectZiina.
export const ziinaWebhookSecretFor = async (tenant: Tenant): Promise<string | null> =>
  tenant.ziinaWebhookSecret ? decryptSecret(tenant.ziinaWebhookSecret) : null
