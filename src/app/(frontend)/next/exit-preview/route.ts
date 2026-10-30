import { cookies, draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

import { PREVIEW_STORE_COOKIE } from '@/lib/store'

export async function GET() {
  ;(await draftMode()).disable()
  ;(await cookies()).delete(PREVIEW_STORE_COOKIE)
  redirect('/')
}
