'use client'

import { useEffect, useState } from 'react'

// The time where the store is, ticking. Empty until the browser takes over, so server and page never disagree.
export function LiveClock({ zone, place }: { zone: string; place: string }) {
  const [time, setTime] = useState('')

  useEffect(() => {
    const format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit' })
    const tick = () => setTime(format.format(new Date()))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [zone])

  return (
    <span className="num">
      {time || '--:--:--'} {place}
    </span>
  )
}
