// Admin brand marks: the shop-counter glyph in the nav, glyph + wordmark on the login page.
const Glyph = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="counter-glyph">
    <rect width="32" height="32" rx="9" fill="var(--counter-accent)" />
    <path
      d="M9 13.5h14l-1.2 9.2a2 2 0 0 1-2 1.8h-7.6a2 2 0 0 1-2-1.8L9 13.5Z"
      fill="none"
      stroke="var(--counter-on-accent)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M12.5 13.5V12a3.5 3.5 0 0 1 7 0v1.5" fill="none" stroke="var(--counter-on-accent)" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

// Payload renders the nav icon in an 18px breadcrumb slot.
export function AdminIcon() {
  return <Glyph size={18} />
}

export function AdminLogo() {
  return (
    <div className="counter-logo">
      <Glyph size={40} />
      <span className="counter-logo__word">Store admin</span>
    </div>
  )
}
