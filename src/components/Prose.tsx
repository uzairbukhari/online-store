import Link from 'next/link'
import type { ReactNode } from 'react'

import { safeHref, whatsappLink } from '@/lib/social'
import type { Tenant } from '@/payload-types'

// Values a page can pull from the store's settings, so policy and contact pages never go stale:
// write {{email}} or {{whatsapp}} in the text and the current setting is shown.
export const storeTokens = (store: Tenant): Record<string, string> => {
  const money = (value: number | null | undefined) => (value ? `${store.currency} ${value}` : '')
  return {
    store: store.name,
    email: store.notificationEmail ?? '',
    whatsapp: store.whatsappNumber ?? '',
    whatsapp_url: whatsappLink(store.whatsappNumber, store.whatsappMessage) ?? '',
    currency: store.currency,
    free_shipping: money(store.freeShippingThreshold),
    shipping_fee: money(store.shippingFee),
    cod_fee: money(store.codFee),
  }
}

const fillTokens = (text: string, tokens: Record<string, string>) =>
  text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => (key in tokens ? tokens[key] : match))

// **bold**, *italic* and [label](href). Links go through safeHref, so javascript: URLs are dropped.
const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={key}>{part.slice(1, -1)}</em>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link) {
      const href = /^mailto:[^\s<>"']+$/i.test(link[2]) ? link[2] : safeHref(link[2])
      if (!href) return link[1]
      const external = /^(https?:|mailto:)/.test(href)
      return external ? (
        <a key={key} href={href} className="underline decoration-accent underline-offset-4 transition hover:text-accent">
          {link[1]}
        </a>
      ) : (
        <Link key={key} href={href} className="underline decoration-accent underline-offset-4 transition hover:text-accent">
          {link[1]}
        </Link>
      )
    }
    return part
  })
}

// Small, safe formatting for page text: "## Heading", "- bullet", "1. step", **bold**, [links](/path),
// blank lines between paragraphs. Plain text with no markers renders exactly as before.
export function Prose({ body, store }: { body: string; store: Tenant }) {
  const tokens = storeTokens(store)
  const blocks = body.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean)

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const lines = block.split('\n').map((line) => fillTokens(line, tokens))
        const key = `b${index}`

        if (lines[0].startsWith('## ')) {
          const rest = lines.slice(1).join(' ').trim()
          return (
            <div key={key}>
              <h3 className="mt-6 font-heading text-2xl">{inline(lines[0].slice(3), key)}</h3>
              {rest && <p className="mt-2 leading-relaxed text-fg/80">{inline(rest, `${key}r`)}</p>}
            </div>
          )
        }
        if (lines.every((line) => line.startsWith('- '))) {
          return (
            <ul key={key} className="list-disc space-y-2 pl-5 leading-relaxed text-fg/80 marker:text-accent">
              {lines.map((line, i) => (
                <li key={i}>{inline(line.slice(2), `${key}-${i}`)}</li>
              ))}
            </ul>
          )
        }
        if (lines.every((line) => /^\d+\. /.test(line))) {
          return (
            <ol key={key} className="list-decimal space-y-2 pl-5 leading-relaxed text-fg/80 marker:text-accent">
              {lines.map((line, i) => (
                <li key={i}>{inline(line.replace(/^\d+\. /, ''), `${key}-${i}`)}</li>
              ))}
            </ol>
          )
        }
        return (
          <p key={key} className="leading-relaxed text-fg/80">
            {inline(lines.join(' '), key)}
          </p>
        )
      })}
    </div>
  )
}
