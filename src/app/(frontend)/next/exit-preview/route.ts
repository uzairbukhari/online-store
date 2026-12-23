import { cookies, draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

import { PREVIEW_STORE_COOKIE } from '@/lib/store'
import { PREVIEW_PRESET_COOKIE } from '@/lib/theme'

export async function GET() {
  ;(await draftMode()).disable()
  ;(await cookies()).delete(PREVIEW_STORE_COOKIE)
  ;(await cookies()).delete(PREVIEW_PRESET_COOKIE)
  redirect('/')
}
