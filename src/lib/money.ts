export const formatMoney = (amount: number, currency: string, locale = 'en-US'): string => {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

// Avoid floating point drift when adding prices.
export const roundMoney = (amount: number): number => Math.round(amount * 100) / 100
