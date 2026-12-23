import type { Media } from '@/payload-types'

export const mediaOf = (value: number | Media | null | undefined): Media | null =>
  value && typeof value === 'object' ? value : null

// Where to hold a photo that is cropped to a wide frame. A tall photo nobody has set a focal point for
// is held near the top, because that is where the face is.
export const cropPosition = ({ width, height, focalX, focalY }: Pick<Media, 'width' | 'height' | 'focalX' | 'focalY'>): string => {
  const untouched = (focalX ?? 50) === 50 && (focalY ?? 50) === 50
  if (untouched && width && height && height > width) return '50% 12%'
  return `${focalX ?? 50}% ${focalY ?? 50}%`
}
