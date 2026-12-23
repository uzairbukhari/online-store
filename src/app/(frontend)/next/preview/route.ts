import { cookies, draftMode, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { getPayloadClient, PREVIEW_STORE_COOKIE } from '@/lib/store'
import { canEditStore, safePreviewPath } from '@/lib/tenant'
import { PREVIEW_PRESET_COOKIE } from '@/lib/theme'

// Opened by the admin's Live Preview panel. Shows the given store, with draft pages,
// to a signed-in editor of that store.
export async function GET(request: Request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('store') ?? ''
  const path = safePreviewPath(url.searchParams.get('path'))

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return new Response('Sign in to the admin panel to preview the store.', { status: 401 })

  const { docs } = await payload.find({ collection: 'tenants', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const store = docs[0]
  if (!store || !canEditStore(user, store.id)) return new Response('You cannot preview this store.', { status: 403 })

  ;(await draftMode()).enable()
  ;(await cookies()).set(PREVIEW_STORE_COOKIE, store.slug, { httpOnly: true, sameSite: 'lax', path: '/' })
  ;(await cookies()).delete(PREVIEW_PRESET_COOKIE)
  redirect(path)
}
