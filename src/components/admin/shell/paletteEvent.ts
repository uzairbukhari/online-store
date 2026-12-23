export const PALETTE_EVENT = 'counter:palette'

export const openPalette = () => window.dispatchEvent(new Event(PALETTE_EVENT))
