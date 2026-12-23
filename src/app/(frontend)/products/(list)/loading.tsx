import { ProductGridSkeleton } from '@/components/shop/ProductCard'

// Same geometry as the shop page. Kept in this group so product pages can still answer 404.
export default function ShopLoading() {
  return (
    <div className="container-store py-8 sm:py-12" role="status" aria-label="Loading products">
      <div className="skeleton h-[clamp(2.25rem,1.4rem+4vw,4.5rem)] w-60 max-w-full" />
      <div className="mt-6 flex gap-2 sm:mt-8">
        {[64, 96, 112].map((width) => (
          <div key={width} className="skeleton h-10 rounded-control" style={{ width }} />
        ))}
      </div>
      <div className="mb-6 mt-5 min-h-14 border-t border-line" />
      <ProductGridSkeleton />
    </div>
  )
}
