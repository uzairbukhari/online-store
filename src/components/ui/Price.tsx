import { formatMoney } from '@/lib/money'

type Props = { price: number; was?: number | null; currency: string; locale?: string | null; className?: string }

export const isOnSale = (price: number, was?: number | null): was is number => typeof was === 'number' && was > price

export function Price({ price, was, currency, locale, className = '' }: Props) {
  const money = (amount: number) => formatMoney(amount, currency, locale ?? undefined)
  const sale = isOnSale(price, was)
  return (
    <span className={`num inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      {sale && <span className="sr-only">Sale price</span>}
      <span className={sale ? 'font-semibold text-accent-ink' : 'font-medium'}>{money(price)}</span>
      {sale && (
        <>
          <span className="sr-only">Was</span>
          <s className="text-[0.85em] font-normal text-muted">{money(was)}</s>
        </>
      )}
    </span>
  )
}
