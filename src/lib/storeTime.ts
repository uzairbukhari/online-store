// Stores have no time zone setting, so "today" follows the store's currency. The server runs in UTC.
const ZONES: Record<string, string> = {
  AED: 'Asia/Dubai',
  SAR: 'Asia/Riyadh',
  QAR: 'Asia/Qatar',
  KWD: 'Asia/Kuwait',
  BHD: 'Asia/Bahrain',
  OMR: 'Asia/Muscat',
  PKR: 'Asia/Karachi',
  INR: 'Asia/Kolkata',
  BDT: 'Asia/Dhaka',
  GBP: 'Europe/London',
  EUR: 'Europe/Paris',
  USD: 'America/New_York',
  CAD: 'America/Toronto',
  AUD: 'Australia/Sydney',
}

export const DAY = 24 * 60 * 60 * 1000

export const zoneFor = (currency: string | null | undefined) => ZONES[currency ?? ''] ?? 'UTC'

// 2026-12-22, in the store's own time zone.
export const dayKey = (date: Date, zone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

export const hourIn = (date: Date, zone: string) =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).format(date))

// The last `count` calendar days ending today, oldest first. Calendar arithmetic is done on the date
// itself, so a daylight-saving change never skips or repeats a day.
export const lastDays = (count: number, now: Date, zone: string): string[] => {
  const today = new Date(`${dayKey(now, zone)}T00:00:00Z`).getTime()
  return Array.from({ length: count }, (_, index) => new Date(today - (count - 1 - index) * DAY).toISOString().slice(0, 10))
}
