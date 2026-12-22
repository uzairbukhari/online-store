import { NavHamburger, NavWrapper } from '@payloadcms/next/client'
import { TenantSelector } from '@payloadcms/plugin-multi-tenant/rsc'
import { Logout } from '@payloadcms/ui'
import { headers } from 'next/headers'
import type { ServerProps, Where } from 'payload'

import { isSuperAdminUser } from '@/access/roles'
import { onColor } from '@/lib/theme'
import type { User } from '@/payload-types'
import { currentStore } from '../lib/currentStore'
import { toConfirm } from '../lib/orderQueries'
import type { IconName } from '../ui/Icon'
import { Icon } from '../ui/Icon'
import { CommandPalette } from './CommandPalette'
import { NavLink } from './NavLink'
import { SearchButton } from './SearchButton'

type Item = { slug: string; label: string; icon: IconName; href?: string; count?: number }

// Sidebar grouped by the job being done: selling, the online store, then the people who run it.
export async function Nav({ payload, permissions, user, viewType, visibleEntities }: ServerProps & { viewType?: string }) {
  if (!user) return null
  const account = user as unknown as User
  const store = await currentStore(payload, account, await headers())
  const superAdmin = isSuperAdminUser(account)
  const scope: Where = store ? { tenant: { equals: store.id } } : {}
  const { totalDocs: waiting } = await payload.count({
    collection: 'orders',
    where: { and: [scope, toConfirm] },
    user,
    overrideAccess: false,
  })

  const admin = payload.config.routes.admin
  const visible = (slug: string) =>
    Boolean(visibleEntities?.collections.includes(slug as never) && permissions?.collections?.[slug]?.read)

  const groups: { title: string | null; items: Item[] }[] = [
    {
      title: null,
      items: [
        { slug: 'home', label: 'Home', icon: 'home', href: admin },
        { slug: 'orders', label: 'Orders', icon: 'orders', count: waiting },
        { slug: 'products', label: 'Products', icon: 'products' },
        { slug: 'categories', label: 'Categories', icon: 'categories' },
        { slug: 'customers', label: 'Customers', icon: 'customers', href: `${admin}/customers` },
        { slug: 'reviews', label: 'Reviews', icon: 'reviews' },
      ],
    },
    {
      title: 'Online store',
      items: [
        { slug: 'pages', label: 'Pages', icon: 'pages' },
        { slug: 'media', label: 'Media', icon: 'media' },
        store
          ? { slug: 'tenants', label: 'Design and settings', icon: 'store', href: `${admin}/collections/tenants/${store.id}` }
          : { slug: 'tenants', label: 'Stores', icon: 'store' },
      ],
    },
    {
      title: superAdmin ? 'Platform' : 'Team',
      items: [
        ...(superAdmin && store ? [{ slug: 'all-stores', label: 'All stores', icon: 'categories', href: `${admin}/collections/tenants` } as const] : []),
        ...(superAdmin ? [{ slug: 'new-store', label: 'New store', icon: 'plus', href: `${admin}/new-store` } as const] : []),
        { slug: 'users', label: 'Users', icon: 'users' },
        { slug: 'payload-mcp-api-keys', label: 'API keys', icon: 'key' },
      ],
    },
  ]

  return (
    <NavWrapper baseClass="nav">
      <nav className="nav__wrap" aria-label="Admin">
        <TenantSelector {...({ label: 'Store', viewType, enabledSlugs: [] } as unknown as React.ComponentProps<typeof TenantSelector>)} />
        {store ? (
          <a className="counter-store-card" href={`/next/preview?store=${encodeURIComponent(store.slug)}&path=/`} target="_blank" rel="noopener">
            <span
              className="counter-store-card__avatar"
              aria-hidden
              style={{ background: store.primaryColor ?? '#19191c', color: onColor(store.primaryColor ?? '#19191c') }}
            >
              {store.name.charAt(0).toUpperCase()}
            </span>
            <span className="counter-store-card__text">
              <span className="counter-store-card__name">{store.name}</span>
              <span className="counter-store-card__hint">View store</span>
            </span>
            <Icon name="external" size={14} />
          </a>
        ) : null}
        <SearchButton />

        {groups.map(({ title, items }) => {
          const shown = items.filter((item) => item.href || visible(item.slug))
          return shown.length ? (
            <div key={title ?? 'main'}>
              {title ? <p className="counter-nav-title">{title}</p> : null}
              <ul className="counter-nav-group">
                {shown.map((item) => (
                  <li key={item.slug}>
                    <NavLink
                      id={`nav-${item.slug}`}
                      href={item.href ?? `${admin}/collections/${item.slug}`}
                      exact={item.slug === 'home' || item.slug === 'all-stores'}
                    >
                      <Icon name={item.icon} size={17} />
                      {item.label}
                      {item.count ? (
                        <span className="counter-nav-count" aria-label={`${item.count} new`}>
                          {item.count > 99 ? '99+' : item.count}
                        </span>
                      ) : null}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        })}

        <div className="nav__controls">
          <NavLink className="counter-nav-user" href={`${admin}/account`} exact>
            {account.email}
          </NavLink>
          <Logout />
        </div>
      </nav>
      <div className="nav__header">
        <div className="nav__header-content">
          <NavHamburger baseClass="nav" />
        </div>
      </div>
      <CommandPalette admin={admin} store={store ? { id: store.id, slug: store.slug, name: store.name } : null} superAdmin={superAdmin} />
    </NavWrapper>
  )
}
