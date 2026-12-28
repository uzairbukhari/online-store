import Link from 'next/link'

import type { SocialLink } from '@/lib/social'
import type { Tenant } from '@/payload-types'
import { RollText } from './RollText'
import { Ruler } from './Ruler'

type Props = { store: Tenant; pages: { title: string; slug: string }[]; socials: SocialLink[]; whatsapp: string | null }

export function CinemaFooter({ store, pages, socials, whatsapp }: Props) {
  const outside = [...socials.map(({ label, url }) => ({ label, url })), ...(whatsapp ? [{ label: 'WhatsApp', url: whatsapp }] : [])]
  return (
    <footer className="site-footer cinema-footer">
      <Ruler />
      <p className="cinema-footer-call">
        <Link href="/products">
          <RollText>{store.footerHeading?.trim() || 'Shop the collection'}</RollText>
        </Link>
      </p>
      <Ruler flip />
      <div className={`cinema-footer-foot ${whatsapp ? 'max-lg:pb-24' : ''}`}>
        <p>
          © {new Date().getFullYear()} {store.name}
        </p>
        <ul>
          {pages.map((page) => (
            <li key={page.slug}>
              <Link href={`/${page.slug}`} className="nav-word">
                <RollText>{page.title}</RollText>
              </Link>
            </li>
          ))}
          {outside.map((link) => (
            <li key={link.label}>
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="nav-word">
                <RollText>{link.label}</RollText>
              </a>
            </li>
          ))}
        </ul>
        <p>Prices in {store.currency}</p>
      </div>
    </footer>
  )
}
