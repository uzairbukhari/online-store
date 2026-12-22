import { roundMoney } from './money'

type Priced = { price: number; compareAtPrice?: number | null }

// A sale is always taken off the full price, so putting an item on sale twice does not stack.
export const startSale = ({ price, compareAtPrice }: Priced, percent: number) => {
  const full = compareAtPrice && compareAtPrice > price ? compareAtPrice : price
  const reduced = full * (1 - percent / 100)
  // Whole numbers for whole-number prices, so 4,999 becomes 3,999 rather than 3,999.20.
  return { price: Number.isInteger(full) ? Math.round(reduced) : roundMoney(reduced), compareAtPrice: full }
}

export const endSale = ({ price, compareAtPrice }: Priced) => ({
  price: compareAtPrice && compareAtPrice > price ? compareAtPrice : price,
  compareAtPrice: null,
})
