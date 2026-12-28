'use client'

import * as m from 'motion/react-m'
import Image from 'next/image'
import { useState } from 'react'

import { useProductColor } from '../product/ProductColor'
import { Lightbox, type GalleryImage } from '../product/ProductGallery'
import { Sheet } from '../ui/Sheet'
import { Appear } from './Appear'

type Props = { title: string; images: GalleryImage[]; colorImages: Record<string, GalleryImage> }

const usePhotos = ({ images, colorImages }: Omit<Props, 'title'>) => {
  const { color } = useProductColor()
  const chosen = color ? colorImages[color] : undefined
  return chosen ? [chosen, ...images.filter(({ id }) => id !== chosen.id)] : images
}

// The opening photo, nearly the whole screen. Picking a color swaps it for that color's photo.
export function LeadPhoto({ title, ...props }: Props) {
  const [photo] = usePhotos(props)
  return (
    <div className="lead-photo">
      {photo ? (
        <m.div key={photo.id} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}>
          <Image src={photo.url} alt={photo.alt} fill priority sizes="100vw" className="object-cover" style={{ objectPosition: photo.position }} />
        </m.div>
      ) : (
        <span className="cinema-h2 absolute inset-0 flex items-center justify-center p-6 text-center text-muted">{title}</span>
      )}
    </div>
  )
}

// Every photo uncropped, two to a row. With an odd number the last one runs the full width.
export function PhotoWall({ title, ...props }: Props) {
  const photos = usePhotos(props)
  const [open, setOpen] = useState<number | null>(null)
  if (!photos.length) return null
  return (
    <section aria-label={`${title} photos`} className="photo-wall" data-count={photos.length}>
      {photos.map((photo, index) => (
        <Appear key={photo.id} className="photo-wall-item">
          <button type="button" onClick={() => setOpen(index)} aria-label={`View photo ${index + 1} of ${photos.length} full screen`} className="absolute inset-0 cursor-zoom-in">
            <Image src={photo.url} alt={photo.alt} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" style={{ objectPosition: photo.position }} />
          </button>
        </Appear>
      ))}
      <Sheet open={open !== null} onClose={() => setOpen(null)} label={`${title} photos`} side="full">
        {open !== null && <Lightbox images={photos} start={open} onClose={() => setOpen(null)} />}
      </Sheet>
    </section>
  )
}
