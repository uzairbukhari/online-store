import Image from 'next/image'
import Link from 'next/link'

import { fillTokens, storeTokens } from '@/components/Prose'
import { formatMoney } from '@/lib/money'
import { cropPosition, mediaOf } from '@/lib/media'
import { getStoreSummary } from '@/lib/reviews'
import { placeFor, zoneFor } from '@/lib/storeTime'
import type { HeroBlock, Tenant } from '@/payload-types'
import { LiveClock } from './LiveClock'
import { PhotoEdge } from './PhotoEdge'

const SHADE = { none: 0, light: 0.12, medium: 0.28, dark: 0.5, fade: 0.28 }

// The first words are bright and the rest see-through, like a two-part wordmark.
export const splitTitle = (title: string): [string, string] => {
  const words = title.trim().split(/\s+/)
  const at = Math.max(1, Math.floor(words.length / 2))
  return [words.slice(0, at).join(' '), words.slice(at).join(' ')]
}

export async function StudioHero({ block, store }: { block: HeroBlock; store: Tenant }) {
  const image = mediaOf(block.image)
  const tokens = storeTokens(store)
  const [bright, dim] = splitTitle(fillTokens(block.heading, tokens))
  const reviews = await getStoreSummary(store.id)
  const free = store.freeShippingThreshold
  const facts = [
    block.eyebrow || store.tagline || 'New collection',
    free
      ? `Free delivery over ${formatMoney(free, store.currency, store.locale ?? undefined)}`
      : store.shippingFee
        ? 'Nationwide delivery'
        : 'Free delivery',
    <LiveClock key="clock" zone={zoneFor(store.currency)} place={placeFor(store.currency)} />,
    ...(reviews.count > 0
      ? [`${reviews.average.toFixed(1)}/5 customer rating`]
      : store.codEnabled
        ? ['Cash on delivery']
        : []),
  ]

  return (
    <section className={`studio-hero studio-bleed relative flex flex-col overflow-hidden ${image?.url ? 'bg-black text-white' : ''}`}>
      {image?.url && (
        <>
          <Image
            src={image.url}
            alt={image.alt}
            fill
            priority
            sizes="100vw"
            className="hero-zoom object-cover"
            style={{ objectPosition: cropPosition(image) }}
          />
          <div aria-hidden className="absolute inset-0 bg-black" style={{ opacity: SHADE[block.overlay ?? 'medium'] }} />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          <PhotoEdge />
        </>
      )}
      <div className="container-store relative flex flex-1 flex-col items-center justify-end gap-5 pb-14 pt-32 text-center md:justify-center md:pb-10">
        <h1 className="studio-title">
          <span className="blur-in inline-block">{bright}</span>{' '}
          {dim && <span className="blur-in inline-block opacity-60 [--blur-delay:120ms]">{dim}</span>}
        </h1>
        {block.subheading && (
          <p className="blur-in max-w-md whitespace-pre-line text-lg font-medium leading-snug [--blur-delay:240ms]">{fillTokens(block.subheading, tokens)}</p>
        )}
        {(block.ctaLabel || block.secondaryLabel) && (
          <div className="blur-in mt-2 flex flex-wrap justify-center gap-3 [--blur-delay:360ms]">
            {block.ctaLabel && (
              <Link href={block.ctaHref || '/products'} className={image?.url ? 'btn !bg-white !text-black' : 'btn'}>
                {block.ctaLabel}
              </Link>
            )}
            {block.secondaryLabel && (
              <Link
                href={block.secondaryHref || '/products'}
                className={`btn-outline ${image?.url ? '!border-white/50 text-white backdrop-blur-sm hover:!border-white hover:bg-white/10' : ''}`}
              >
                {block.secondaryLabel}
              </Link>
            )}
          </div>
        )}
      </div>
      <ul className="studio-facts container-store relative pb-6">
        {facts.map((fact, index) => (
          <li key={index} className="blur-in [--blur-delay:480ms]">
            {fact}
          </li>
        ))}
      </ul>
    </section>
  )
}
