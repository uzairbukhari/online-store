// Minimal Ziina API client. Docs: https://docs.ziina.com/api-reference/payment-intent
// Amounts are integers in minor units (fils for AED); the minimum payment is 2 AED.

export class ZiinaError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

export type ZiinaStatus = 'requires_payment_instrument' | 'requires_user_action' | 'pending' | 'completed' | 'failed' | 'canceled'

export type ZiinaPaymentIntent = {
  id: string
  amount: number
  currency_code: string
  status: ZiinaStatus
  redirect_url?: string
}

// Only AED is enabled for now; add a currency here once its minor-unit rules are checked.
export const ZIINA_CURRENCIES = ['AED']
export const ZIINA_MIN_AMOUNT = 2

export const isZiinaCurrency = (currency: string | null | undefined) =>
  ZIINA_CURRENCIES.includes((currency ?? '').toUpperCase())

// 150.00 AED -> 15000 fils.
export const toMinorUnits = (amount: number) => Math.round(amount * 100)

const baseUrl = () => process.env.ZIINA_API_BASE || 'https://api-v2.ziina.com/api'

const call = async <T>(apiKey: string, path: string, init?: { method: string; body?: unknown }): Promise<T> => {
  let response: Response
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method: init?.method ?? 'GET',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ZiinaError('Could not reach Ziina')
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new ZiinaError('Ziina rejected the API key', response.status)
    throw new ZiinaError(`Ziina returned ${response.status}`, response.status)
  }
  return (await response.json()) as T
}

export const createPaymentIntent = (
  apiKey: string,
  input: {
    amount: number
    currency: string
    message: string
    successUrl: string
    cancelUrl: string
    failureUrl: string
    test: boolean
    // Unix time in milliseconds.
    expiry?: number
  },
) =>
  call<ZiinaPaymentIntent>(apiKey, '/payment_intent', {
    method: 'POST',
    body: {
      amount: input.amount,
      currency_code: input.currency,
      message: input.message,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      failure_url: input.failureUrl,
      test: input.test,
      ...(input.expiry ? { expiry: String(input.expiry) } : {}),
    },
  })

export const getPaymentIntent = (apiKey: string, id: string) =>
  call<ZiinaPaymentIntent>(apiKey, `/payment_intent/${encodeURIComponent(id)}`)

// Ziina keeps one webhook URL per account; this overwrites it.
export const registerWebhook = async (apiKey: string, url: string, secret: string) => {
  const result = await call<{ success: boolean; error?: string }>(apiKey, '/webhook', {
    method: 'POST',
    body: { url, secret },
  })
  if (!result.success) throw new ZiinaError(result.error || 'Ziina did not accept the webhook')
}
