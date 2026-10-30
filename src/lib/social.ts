export const SOCIAL_PLATFORMS = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  youtube: 'YouTube',
  whatsapp: 'WhatsApp',
  x: 'X (Twitter)',
  pinterest: 'Pinterest',
  snapchat: 'Snapchat',
} as const

export type SocialPlatform = keyof typeof SOCIAL_PLATFORMS

export const SOCIAL_OPTIONS = (Object.entries(SOCIAL_PLATFORMS) as [SocialPlatform, string][]).map(
  ([value, label]) => ({ label, value }),
)

// Only http(s) links are rendered, so a stored "javascript:" URL can never reach the page.
export const safeUrl = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

// Store-entered links: a same-site path ("/products") or an http(s) URL. Anything else is dropped.
export const safeHref = (value: unknown): string | null => safePath(value) ?? safeUrl(value)

// A path on this site. Browsers drop tabs/newlines and treat "\" as "/", so "/\t/evil.com"
// would become "//evil.com"; resolving against a fixed origin catches all such tricks.
export const safePath = (value: unknown): string | null => {
  if (typeof value !== 'string' || !value.startsWith('/') || /[\x00-\x1f\x7f\\]/.test(value)) return null
  try {
    const url = new URL(value, 'http://same.site')
    const path = url.pathname + url.search + url.hash
    // Normalizing can turn "/.//evil.com" into "//evil.com", so check the result too.
    return url.origin === 'http://same.site' && !path.startsWith('//') ? path : null
  } catch {
    return null
  }
}

export const validateHref = (value: unknown) =>
  !value || safeHref(value) ? true : 'Enter a path like /products or a full https:// link'

export const validateSocialUrl =(value: unknown) =>
  safeUrl(value) ? true : 'Enter a full link starting with https://, e.g. https://instagram.com/yourstore'

// wa.me wants the number in international format with digits only, e.g. 923001234567.
export const whatsappDigits = (number: unknown): string | null => {
  if (typeof number !== 'string') return null
  let digits = number.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  return digits.length >= 8 && digits.length <= 15 ? digits : null
}

export const whatsappLink = (number: unknown, message?: string | null): string | null => {
  const digits = whatsappDigits(number)
  if (!digits) return null
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}

export type SocialLink = { platform: SocialPlatform; url: string; label: string }

export const socialLinks = (rows: { platform?: string | null; url?: string | null }[] | null | undefined): SocialLink[] =>
  (rows ?? []).flatMap((row) => {
    const url = safeUrl(row.url)
    if (!url || !row.platform || !(row.platform in SOCIAL_PLATFORMS)) return []
    const platform = row.platform as SocialPlatform
    return [{ platform, url, label: SOCIAL_PLATFORMS[platform] }]
  })
