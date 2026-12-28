import { summarize } from '@/lib/reviews'
import type { Review } from '@/payload-types'
import { ReviewCard } from '../ReviewCard'

export function ProductReviews({ title, reviews }: { title: string; reviews: Review[] }) {
  const rating = summarize(reviews)
  if (!rating.count) return null
  return (
    <section id="reviews" className="mt-20 scroll-mt-28 border-t border-line pt-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: title,
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: rating.average.toFixed(1),
              reviewCount: rating.count,
            },
          }).replace(/</g, '\\u003c'),
        }}
      />
      <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
        <div className="flex flex-col gap-4">
          <h2 className="section-title">Reviews</h2>
          <p className="flex items-baseline gap-3">
            <span className="font-heading num text-5xl leading-none">{rating.average.toFixed(1)}</span>
            <span className="text-sm text-muted">out of 5 · {rating.count} review{rating.count === 1 ? '' : 's'}</span>
          </p>
          <ul className="flex flex-col gap-2 text-sm">
            {([5, 4, 3, 2, 1] as const).map((stars) => (
              <li key={stars} className="flex items-center gap-3">
                <span className="w-14">{stars} star{stars === 1 ? '' : 's'}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(rating.counts[stars] / rating.count) * 100}%` }} />
                </span>
                <span className="num w-5 text-right">{rating.counts[stars]}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} showProduct={false} />
          ))}
        </div>
      </div>
    </section>
  )
}
