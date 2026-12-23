import { DefaultTemplate } from '@payloadcms/next/templates'
import { SetStepNav } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'

import { isSuperAdminUser } from '@/access/roles'
import { NewStoreForm } from './NewStoreForm'

// Guided set-up for a new store. Super admins only, like the store list itself.
export function NewStoreView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  if (!req.user) redirect('/admin/login?redirect=%2Fadmin%2Fnew-store')
  if (!isSuperAdminUser(req.user)) redirect('/admin')

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user}
      viewActions={req.payload.config.admin.components.actions}
      visibleEntities={visibleEntities}
    >
      <SetStepNav nav={[{ label: 'Stores', url: '/admin/collections/tenants' }, { label: 'New store' }]} />
      <div className="counter-page">
        <header className="counter-page__head">
          <div>
            <h1>New store</h1>
            <p>Creates the store with its look, categories and home page. You can change all of it later.</p>
          </div>
        </header>
        <NewStoreForm />
      </div>
    </DefaultTemplate>
  )
}
