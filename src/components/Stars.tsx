// Filled and empty stars in the store's accent color. Decorative: the rating is also given as text.
export function Stars({ rating, className = '' }: { rating: number; className?: string }) {
  const full = Math.round(rating)
  return (
    <span aria-hidden className={`tracking-[0.1em] text-accent-ink ${className}`}>
      {'★'.repeat(full)}
      <span className="opacity-30">{'★'.repeat(5 - full)}</span>
    </span>
  )
}
