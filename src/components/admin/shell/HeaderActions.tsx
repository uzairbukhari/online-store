import { headers } from 'next/headers'
import type { ServerProps } from 'payload'

import type { User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { Icon } from '../ui/Icon'
import { TopSearch } from './TopSearch'

// Top bar on every admin page: search, and the live store one click away.
export async function HeaderActions({ payload, user }: ServerProps) {
  if (!user) return null
  const store = await currentStore(payload, user as unknown as User, await headers())
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      <TopSearch />
      {store ? (
        <a
          className="counter-top-action"
          href={`/next/preview?store=${encodeURIComponent(store.slug)}&path=/`}
          target="_blank"
          rel="noopener"
          aria-label={`View ${store.name}`}
        >
          <Icon name="external" size={15} />
          <span>View store</span>
        </a>
      ) : null}
    </div>
  )
}
