'use client'

import { useId, useRef, useState } from 'react'

import { formatMoney } from '@/lib/money'
import type { SalesDay } from '@/lib/salesReport'

const WIDTH = 720
const HEIGHT = 220
const LEFT = 48
const RIGHT = 12
const TOP = 12
const BOTTOM = 26

type Metric = 'sales' | 'orders'

// A round number at or above the largest value, so gridlines land on clean ticks.
const niceMax = (value: number) => {
  if (value <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 4, 5, 8, 10].map((step) => step * power).find((step) => step >= value) ?? value
}

const dayLabel = (date: string, locale: string, long = false) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', ...(long ? { weekday: 'short' } : {}) })

// Sales or orders per day, with the period before as a quiet second line. Hover, touch or arrow keys read a day.
export function SalesChart({ days, currency, locale }: { days: SalesDay[]; currency: string | null; locale: string }) {
  const [metric, setMetric] = useState<Metric>(currency ? 'sales' : 'orders')
  const [active, setActive] = useState<number | null>(null)
  const plot = useRef<SVGSVGElement>(null)
  const title = useId()

  const max = niceMax(Math.max(...days.flatMap((day) => [day[metric], day.was[metric]]), 0))
  const x = (index: number) => LEFT + (index / Math.max(days.length - 1, 1)) * (WIDTH - LEFT - RIGHT)
  const y = (value: number) => TOP + (1 - value / max) * (HEIGHT - TOP - BOTTOM)
  const line = (read: (day: SalesDay) => number) => days.map((day, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)} ${y(read(day)).toFixed(1)}`).join('')
  const now = line((day) => day[metric])
  const format = (value: number) => (metric === 'sales' && currency ? formatMoney(value, currency, locale) : `${value} ${value === 1 ? 'order' : 'orders'}`)
  const tick = (value: number) => new Intl.NumberFormat(locale, value >= 10000 ? { notation: 'compact' } : {}).format(value)

  const pointAt = (clientX: number) => {
    const box = plot.current?.getBoundingClientRect()
    if (!box) return
    const position = ((clientX - box.left) / box.width) * WIDTH
    const index = Math.round(((position - LEFT) / (WIDTH - LEFT - RIGHT)) * (days.length - 1))
    setActive(Math.min(Math.max(index, 0), days.length - 1))
  }

  const labels = [0, Math.floor((days.length - 1) / 2), days.length - 1]
  const shown = active === null ? null : days[active]

  return (
    <div className="counter-chart">
      <div className="counter-chart__bar">
        <ul className="counter-chart__legend">
          <li>This period</li>
          <li className="is-before">Period before</li>
        </ul>
        {currency ? (
          <div className="counter-segment" role="group" aria-label="Show in the chart">
            {(['sales', 'orders'] as const).map((value) => (
              <button key={value} type="button" aria-pressed={metric === value} onClick={() => setMetric(value)}>
                {value === 'sales' ? 'Sales' : 'Orders'}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="counter-chart__plot">
        <svg
          ref={plot}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-labelledby={title}
          tabIndex={0}
          onPointerMove={(event) => pointAt(event.clientX)}
          onPointerDown={(event) => pointAt(event.clientX)}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
            if (!step) return
            event.preventDefault()
            setActive((index) => Math.min(Math.max((index ?? (step > 0 ? -1 : days.length)) + step, 0), days.length - 1))
          }}
        >
          <title id={title}>{`${metric === 'sales' ? 'Sales' : 'Orders'} per day, last ${days.length} days. Use the arrow keys to read each day.`}</title>
          {[0, 0.5, 1].map((part) => (
            <g key={part}>
              <line className="counter-chart__grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(max * part)} y2={y(max * part)} />
              <text className="counter-chart__tick" x={LEFT - 8} y={y(max * part) + 4} textAnchor="end">
                {tick(max * part)}
              </text>
            </g>
          ))}
          {labels.map((index, position) => (
            <text key={index} className="counter-chart__tick" x={x(index)} y={HEIGHT - 6} textAnchor={(['start', 'middle', 'end'] as const)[position]}>
              {dayLabel(days[index].date, locale)}
            </text>
          ))}
          <path className="counter-chart__area" d={`${now}L${x(days.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} />
          <path className="counter-chart__before" d={line((day) => day.was[metric])} />
          <path className="counter-chart__line" d={now} />
          {active !== null && shown ? (
            <g>
              <line className="counter-chart__cross" x1={x(active)} x2={x(active)} y1={TOP} y2={y(0)} />
              <circle className="counter-chart__dot is-before" cx={x(active)} cy={y(shown.was[metric])} r="4" />
              <circle className="counter-chart__dot" cx={x(active)} cy={y(shown[metric])} r="4.5" />
            </g>
          ) : null}
        </svg>
        {active !== null && shown ? (
          <div className="counter-chart__tip" role="status" style={{ left: `${(x(active) / WIDTH) * 100}%`, translate: active > days.length / 2 ? 'calc(-100% - 12px)' : '12px' }}>
            <p>
              <strong>{format(shown[metric])}</strong> {dayLabel(shown.date, locale, true)}
            </p>
            <p className="is-before">
              <strong>{format(shown.was[metric])}</strong> {dayLabel(shown.was.date, locale, true)}
            </p>
          </div>
        ) : null}
      </div>

      <details className="counter-chart__table">
        <summary>Show as a table</summary>
        <div>
          <table className="counter-table">
            <thead>
              <tr>
                <th scope="col">Day</th>
                {currency ? <th scope="col">Sales</th> : null}
                <th scope="col">Orders</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((day) => (
                <tr key={day.date}>
                  <td>{dayLabel(day.date, locale, true)}</td>
                  {currency ? <td className="counter-num">{formatMoney(day.sales, currency, locale)}</td> : null}
                  <td className="counter-num">{day.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
