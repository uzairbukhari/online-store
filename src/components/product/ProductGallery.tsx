'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { Icon, Sheet } from '../ui/Sheet'
import { useProductColor } from './ProductColor'

export type GalleryImage = { id: number; url: string; alt: string; thumb: string; position?: string }

type Props = {
  title: string
  images: GalleryImage[]
  // Photo per color name; the chosen color's photo goes first.
  colorImages?: Record<string, GalleryImage>
}

// Swipeable image carousel (CSS scroll snap) with arrows, thumbnails and a full-screen view.
export function ProductGallery({ title, images: productImages, colorImages = {} }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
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
    if (element?.clientWidth) setActive(Math.round(element.scrollLeft / element.clientWidth))
  }

  const several = images.length > 1

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-start lg:gap-4">
      {/* Edge to edge on phones, where the photo is the page. */}
      <div className="group/gallery relative -mx-4 min-w-0 sm:mx-0 sm:flex-1">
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
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto bg-soft sm:rounded-store"
        >
          {images.map((image, index) => (
            <div
              key={image.id}
              className="relative aspect-[4/5] w-full shrink-0 snap-center"
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${images.length}`}
            >
              <Image src={image.url} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              <button type="button" tabIndex={-1} aria-hidden className="absolute inset-0 cursor-zoom-in" onClick={() => setZoomed(true)} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label="View photo full screen"
          className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full bg-bg/90 text-fg shadow-sm transition hover:bg-bg"
        >
          <Icon name="expand" size={18} />
        </button>

        {several && (
          <>
            <Arrow side="left" onClick={() => goTo(active - 1)} />
            <Arrow side="right" onClick={() => goTo(active + 1)} />
            <span className="num absolute bottom-3 right-3 rounded-full bg-bg/90 px-2.5 py-1 text-xs text-fg lg:hidden">
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {several && (
        <div className="no-scrollbar hidden shrink-0 gap-2 overflow-auto p-0.5 sm:flex lg:max-h-[42rem] lg:flex-col">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === active}
              className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-[min(var(--store-radius),10px)] transition ${index === active ? 'ring-1 ring-fg ring-offset-2 ring-offset-bg' : 'opacity-70 hover:opacity-100'}`}
            >
              <Image src={image.thumb} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <Sheet open={zoomed} onClose={() => setZoomed(false)} label={`${title} photos`} side="full">
        {zoomed && <Lightbox images={images} start={active} onClose={() => setZoomed(false)} />}
      </Sheet>
    </div>
  )
}

function Arrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous photo' : 'Next photo'}
      className={`absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 text-fg shadow-sm transition hover:bg-bg focus-visible:opacity-100 lg:flex lg:opacity-0 lg:group-hover/gallery:opacity-100 ${side === 'left' ? 'left-3' : 'right-3'}`}
    >
      <Icon name={side === 'left' ? 'chevronLeft' : 'chevronRight'} />
    </button>
  )
}

// One photo at a time, whole. Click to zoom to the point under the cursor.
export function Lightbox({ images, start, onClose }: { images: GalleryImage[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start)
  const [origin, setOrigin] = useState<string | null>(null)
  const image = images[index]
  const go = (step: number) => {
    setOrigin(null)
    setIndex((index + step + images.length) % images.length)
  }
  return (
    <div
      className="relative flex h-full flex-col"
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') go(1)
        if (event.key === 'ArrowLeft') go(-1)
      }}
    >
      <div className="flex items-center justify-between py-2 pl-5 pr-3">
        <span className="num text-sm text-muted" aria-live="polite">
          {index + 1} / {images.length}
        </span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
      </div>
      <button
        type="button"
        className={`relative min-h-0 flex-1 overflow-hidden ${origin ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
        aria-label={origin ? 'Zoom out' : 'Zoom in'}
        onClick={(event) => {
          if (origin) return setOrigin(null)
          const box = event.currentTarget.getBoundingClientRect()
          // Keyboard clicks carry no position, so zoom to the middle.
          const [x, y] = event.detail ? [event.clientX - box.left, event.clientY - box.top] : [box.width / 2, box.height / 2]
          setOrigin(`${(x / box.width) * 100}% ${(y / box.height) * 100}%`)
        }}
      >
        <Image
          key={image.id}
          src={image.url}
          alt={image.alt}
          fill
          sizes="100vw"
          className="object-contain transition-transform duration-300 ease-sheet"
          style={{ transform: origin ? 'scale(2.2)' : undefined, transformOrigin: origin ?? 'center' }}
        />
      </button>
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button type="button" className="icon-btn border border-line" onClick={() => go(-1)} aria-label="Previous photo">
            <Icon name="chevronLeft" />
          </button>
          <button type="button" className="icon-btn border border-line" onClick={() => go(1)} aria-label="Next photo">
            <Icon name="chevronRight" />
          </button>
        </div>
      )}
    </div>
  )
}
