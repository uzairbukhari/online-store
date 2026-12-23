'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

const SPEED = 45 // pixels a second
const REST = 2500 // how long it waits after the shopper has moved it

// A row that drifts by itself in an endless loop. It is an ordinary scroll area, so it can also be
// swiped, wheeled or tabbed through, and it waits while someone is using it.
export function Gallery({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState(false)
  const [paused, setPaused] = useState(false)

  // Without the loop there is no need for the second copy.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setMoving(!reduced.matches && document.body.dataset.motion !== 'none')
    update()
    reduced.addEventListener('change', update)
    return () => reduced.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const box = track.current
    if (!box || !moving || paused) return
    let frame = 0
    let last = 0
    let at = box.scrollLeft
    let restUntil = 0
    let held = false
    let visible = false

    const step = (now: number) => {
      const passed = Math.min(now - last, 50)
      last = now
      const lap = box.scrollWidth / 2
      if (held || now < restUntil) at = box.scrollLeft
      else {
        at += (SPEED * passed) / 1000
        if (at >= lap) at -= lap
        box.scrollLeft = at
      }
      frame = requestAnimationFrame(step)
    }
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) return
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) {
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
    })
    watch.observe(box)

    const rest = () => (restUntil = performance.now() + REST)
    const hold = () => (held = true)
    const release = () => {
      held = false
    }
    const releaseTouch = () => {
      held = false
      rest()
    }
    const enter = (event: PointerEvent) => event.pointerType === 'mouse' && hold()
    const leave = (event: PointerEvent) => event.pointerType === 'mouse' && release()
    box.addEventListener('pointerenter', enter)
    box.addEventListener('pointerleave', leave)
    box.addEventListener('focusin', hold)
    box.addEventListener('focusout', release)
    box.addEventListener('touchstart', hold, { passive: true })
    box.addEventListener('touchend', releaseTouch)
    box.addEventListener('touchcancel', releaseTouch)
    box.addEventListener('wheel', rest, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      box.removeEventListener('pointerenter', enter)
      box.removeEventListener('pointerleave', leave)
      box.removeEventListener('focusin', hold)
      box.removeEventListener('focusout', release)
      box.removeEventListener('touchstart', hold)
      box.removeEventListener('touchend', releaseTouch)
      box.removeEventListener('touchcancel', releaseTouch)
      box.removeEventListener('wheel', rest)
    }
  }, [moving, paused])

  return (
    <div role="region" aria-label={label}>
      <div ref={track} className="gallery no-scrollbar flex overflow-x-auto py-4">
        <div className="flex shrink-0">{children}</div>
        {moving && (
          <div className="flex shrink-0" aria-hidden inert>
            {children}
          </div>
        )}
      </div>
      {moving && (
        <div className="container-store flex justify-end">
          <button type="button" className="nav-word text-muted hover:text-fg" onClick={() => setPaused(!paused)}>
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
      )}
    </div>
  )
}
