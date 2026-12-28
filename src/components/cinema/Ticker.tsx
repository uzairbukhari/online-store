import { Ruler } from './Ruler'

export type TickerItem = { title: string; text?: string | null }

// Short promises drifting past between two rulers.
export function Ticker({ items }: { items: TickerItem[] }) {
  // Two identical halves, each wide enough for a large screen, so the loop has no seam.
  const half = Array.from({ length: Math.ceil(10 / items.length) }, () => items).flat()
  return (
    <section className="ticker">
      <ul className="sr-only">
        {items.map((item) => (
          <li key={item.title}>{[item.title, item.text].filter(Boolean).join('. ')}</li>
        ))}
      </ul>
      <Ruler />
      <div aria-hidden className="overflow-hidden">
        <div className="marquee-track ticker-track">
          {[...half, ...half].map((item, index) => (
            <span key={index}>{item.title}</span>
          ))}
        </div>
      </div>
      <Ruler flip />
    </section>
  )
}
