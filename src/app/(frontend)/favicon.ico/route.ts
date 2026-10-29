import { mediaOf } from '@/lib/media'
import { getStore } from '@/lib/store'

// Browsers request /favicon.ico directly; send them to the current store's icon.
export async function GET(request: Request) {
  const store = await getStore()
  const icon = store ? mediaOf(store.icon)?.url : null
  if (!icon) return new Response(null, { status: 404 })
  return Response.redirect(new URL(icon, request.url), 302)
}
