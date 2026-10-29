import type { Media } from '@/payload-types'

export const mediaOf = (value: number | Media | null | undefined): Media | null =>
  value && typeof value === 'object' ? value : null
