import type { CSSProperties } from 'react'
import Link from 'next/link'

import { fillTokens, storeTokens } from '@/components/Prose'
import { LiveClock } from '@/components/studio/LiveClock'
import { cropPosition, mediaOf } from '@/lib/media'
import { placeFor, zoneFor } from '@/lib/storeTime'
import type { HeroBlock, Tenant } from '@/payload-types'
import { Appear } from './Appear'
import { Footage } from './Footage'
import { RollText } from './RollText'

const SHADE = { none: 0, light: 0.1, medium: 0.22, dark: 0.45, fade: 0.22 }

// How many letters one line of the title has to hold. The type is sized from it, so a store's name fills
// the screen whether it is short or long.
export const titleLength = (title: string): number => {
  const { length } = title.trim()
  if (length <= 18) return Math.max(length, 6)
  const longestWord = Math.max(...title.trim().split(/\s+/).map((word) => word.length))
  return Math.max(longestWord, Math.ceil(length / 2) + 3)
}

export function CinemaHero({ block, store }: { block: HeroBlock; store: Tenant }) {
  const image = mediaOf(block.image)
  const tokens = storeTokens(store)
  const title = fillTokens(block.heading, tokens).trim()
  const place = placeFor(store.currency)
  const links = [
    ...(block.ctaLabel ? [{ label: block.ctaLabel, href: block.ctaHref || '/products' }] : []),
    ...(block.secondaryLabel ? [{ label: block.secondaryLabel, href: block.secondaryHref || '/products' }] : []),
  ]

  return (
    <section data-photo={image?.url ? '' : undefined} className={`cinema-hero ${image?.url ? 'on-photo' : ''}`}>
      {image?.url && (
        <>
          <Footage shots={[{ url: image.url, position: cropPosition(image) }]} alt={image.alt} priority />
          <div aria-hidden className="absolute inset-0 bg-black" style={{ opacity: SHADE[block.overlay ?? 'medium'] }} />
          <div aria-hidden className="cinema-hero-foot" />
        </>
      )}
      <Appear className="relative">
        <h1 className={`cinema-title ${title.length <= 18 ? 'whitespace-nowrap' : ''}`} style={{ '--letters': titleLength(title) } as CSSProperties}>
          {title}
        </h1>
      </Appear>
      <Appear className="cinema-hero-below" delay={0.25}>
        {block.subheading && <p className="mx-auto max-w-md whitespace-pre-line text-balance font-medium">{fillTokens(block.subheading, tokens)}</p>}
        {links.length > 0 && (
          <p className="mt-4 flex flex-wrap justify-center gap-x-6">
            {links.map((link) => (
              <Link key={link.label} href={link.href} className="word-link">
                <RollText>{link.label}</RollText>
              </Link>
            ))}
          </p>
        )}
      </Appear>
      <ul className="cinema-facts">
        <li>{block.eyebrow || store.tagline || 'New collection'}</li>
        {place && <li>{place}</li>}
        <li>
          <LiveClock zone={zoneFor(store.currency)} place="" />
        </li>
        <li>
          © {store.name} {new Date().getFullYear()}
        </li>
      </ul>
    </section>
  )
}
