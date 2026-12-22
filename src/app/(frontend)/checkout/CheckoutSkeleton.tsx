export function CheckoutSkeleton() {
  return (
    <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_400px]" role="status" aria-label="Loading checkout">
      <div className="space-y-4">
        <div className="skeleton mb-6 h-8 w-32" />
        <div className="skeleton h-18" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="skeleton h-18" />
          <div className="skeleton h-18" />
        </div>
        <div className="skeleton h-24" />
      </div>
      <div className="skeleton hidden h-96 lg:block" />
    </div>
  )
}
