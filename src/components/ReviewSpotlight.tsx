'use client'

import { useEffect, useState } from 'react'

import { Stars } from './Stars'

export type SpotlightReview = { id: number; rating: number; body: string; name: string; meta: string }

// One large quote at a time. Moves on by itself unless the shopper prefers reduced motion.
export function ReviewSpotlight({ reviews }: { reviews: SpotlightReview[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || reviews.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setIndex((current) => (current + 1) % reviews.length), 6000)
    return () => clearInterval(timer)
  }, [paused, reviews.length])

  const review = reviews[index]
  if (!review) return null
  const go = (step: number) => setIndex((index + step + reviews.length) % reviews.length)

  return (
    <div
      className="mx-auto flex max-w-4xl items-center gap-4 sm:gap-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {reviews.length > 1 && (
        <button type="button" aria-label="Previous review" onClick={() => go(-1)} className="btn-outline size-12 shrink-0 !p-0">
          ‹
        </button>
      )}
      <figure className="surface flex flex-1 flex-col items-center gap-5 rounded-store p-8 text-center sm:p-12" aria-live="polite">
        <Stars rating={review.rating} className="text-lg" />
        <span className="sr-only">{review.rating} out of 5 stars</span>
        <blockquote className="font-heading text-2xl leading-snug sm:text-3xl">&ldquo;{review.body}&rdquo;</blockquote>
        <figcaption className="text-sm">
          <span className="font-semibold">{review.name}</span>
          {review.meta && <span className="text-muted"> · {review.meta}</span>}
        </figcaption>
      </figure>
      {reviews.length > 1 && (
        <button type="button" aria-label="Next review" onClick={() => go(1)} className="btn-outline size-12 shrink-0 !p-0">
          ›
        </button>
      )}
    </div>
  )
}
