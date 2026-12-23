// The order number in a list row and the slide-over live in different parts of the page, so they talk by event.
export const PEEK_EVENT = 'counter:peek-order'

export const peekOrder = (id: number | string) => window.dispatchEvent(new CustomEvent(PEEK_EVENT, { detail: id }))
