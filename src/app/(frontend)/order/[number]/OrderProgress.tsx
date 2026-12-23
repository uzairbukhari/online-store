import { Icon } from '@/components/ui/Sheet'

const STEPS = [
  { status: 'pending', label: 'Received' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'shipped', label: 'Shipped' },
  { status: 'delivered', label: 'Delivered' },
]

// Where the order is now. The page always shows the live status, so the link in the receipt
// email doubles as order tracking.
export function OrderProgress({ status }: { status: string }) {
  const current = STEPS.findIndex((step) => step.status === status)
  return (
    <ol className="mt-8 grid grid-cols-4" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const done = index <= current
        return (
          <li key={step.status} aria-current={index === current ? 'step' : undefined} className="relative flex flex-col items-center gap-2 text-center text-xs sm:text-sm">
            {index > 0 && <span aria-hidden className={`absolute right-1/2 top-3.5 h-px w-full ${done ? 'bg-fg' : 'bg-line'}`} />}
            <span className={`relative z-1 flex size-7 items-center justify-center rounded-full border ${done ? 'border-fg bg-fg text-bg' : 'border-line bg-bg'}`}>
              {done && <Icon name="check" size={14} />}
            </span>
            <span className={index === current ? 'font-semibold' : done ? '' : 'text-muted'}>{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
