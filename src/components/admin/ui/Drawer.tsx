'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { Icon } from './Icon'

type DrawerProps = {
  open: boolean
  onClose: () => void
  title: string
  // Buttons beside the close button, e.g. next and previous.
  tools?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

// Slide-over panel on the browser's own modal dialog, which traps focus and restores it on close.
export function Drawer({ open, onClose, title, tools, footer, children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null)
  // The portal needs the browser's document, so it appears once the page has hydrated.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [mounted, open])

  if (!mounted) return null
  return createPortal(
    <dialog
      ref={ref}
      className="counter-drawer"
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <header className="counter-drawer__head">
        <h2>{title}</h2>
        {tools}
        <button type="button" className="counter-btn counter-btn--ghost counter-btn--icon" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <div className="counter-drawer__body">{open ? children : null}</div>
      {footer ? <footer className="counter-drawer__foot">{footer}</footer> : null}
    </dialog>,
    document.body,
  )
}
