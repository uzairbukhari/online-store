'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { useProductColor } from './ProductColor'

type GalleryImage = { id: number; url: string; alt: string; thumb: string }

type Props = {
  title: string
  images: GalleryImage[]
  // Photo per color name; the chosen color's photo goes first.
  colorImages?: Record<string, GalleryImage>
}

// Swipeable image carousel (CSS scroll snap) with arrows and thumbnails.
export function ProductGallery({ title, images: productImages, colorImages = {} }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const { color } = useProductColor()
  const colorImage = color ? colorImages[color] : undefined
  const images = colorImage
    ? [colorImage, ...productImages.filter((image) => image.id !== colorImage.id)]
    : productImages

  useEffect(() => {
    if (!colorImage) return
    track.current?.scrollTo({ left: 0 })
    setActive(0)
  }, [colorImage])

  if (!images.length) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-store bg-soft font-heading text-2xl text-muted">
        {title}
      </div>
    )
  }

  const goTo = (index: number) => {
    const next = (index + images.length) % images.length
    track.current?.scrollTo({ left: next * track.current.clientWidth, behavior: 'smooth' })
    setActive(next)
  }

  const onScroll = () => {
    const element = track.current
    if (element) setActive(Math.round(element.scrollLeft / element.clientWidth))
  }

  const several = images.length > 1

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-start">
      <div className="relative min-w-0 flex-1">
        <div
          ref={track}
          onScroll={onScroll}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') goTo(active + 1)
            if (event.key === 'ArrowLeft') goTo(active - 1)
          }}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${title} photos`}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-store bg-soft outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, index) => (
            <div
              key={image.id}
              className="relative aspect-[4/5] w-full shrink-0 snap-center"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${images.length}`}
            >
              <Image
                src={image.url}
                alt={image.alt}
                fill
                priority={index === 0}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {several && (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-bg/85 text-lg shadow-sm backdrop-blur transition hover:bg-bg"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-bg/85 text-lg shadow-sm backdrop-blur transition hover:bg-bg"
            >
              ›
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-bg/85 px-2.5 py-1 text-xs tabular-nums backdrop-blur">
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {several && (
        <div className="flex shrink-0 gap-2 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:overflow-visible">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === active}
              className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-store border-2 transition sm:w-20 ${index === active ? 'border-fg' : 'border-transparent opacity-60 hover:opacity-100'}`}
            >
              <Image src={image.thumb} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
