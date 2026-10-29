'use client'

export function PrintButton() {
  return (
    <button type="button" className="btn-outline" onClick={() => window.print()}>
      Print receipt
    </button>
  )
}
