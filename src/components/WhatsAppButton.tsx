'use client'

import { usePathname } from 'next/navigation'

import { SocialIcon } from './SocialIcons'

// Floating chat bubble. Hidden on checkout so it never covers the place-order button.
export function WhatsAppButton({ href }: { href: string }) {
  const pathname = usePathname()
  if (pathname.startsWith('/checkout')) return null
  // Product pages have a buy bar along the bottom on phones; sit above it.
  const lift = pathname.startsWith('/products/') ? 'bottom-24 lg:bottom-5' : 'bottom-5'
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`whatsapp-bubble no-print group fixed ${lift} right-4 z-40 flex h-14 min-w-14 items-center justify-center rounded-full bg-[#25d366] px-4 text-white shadow-lg shadow-black/15 ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 hover:bg-[#1ebe5b] hover:shadow-xl sm:right-5`}
    >
      <SocialIcon platform="whatsapp" size={24} />
      {/* Label slides out on hover (desktop only). */}
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-300 group-hover:ml-2 group-hover:max-w-32 group-hover:opacity-100">
        Chat with us
      </span>
    </a>
  )
}
