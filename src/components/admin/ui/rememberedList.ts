// Keeps a list's filters, search and page for this browser tab, so opening a record and coming back
// does not lose them.
const key = (collection: string) => `counter:list:${collection}`

export const rememberList = (collection: string, search: string) => {
  // Inside a picker drawer the address belongs to the page behind it.
  if (!window.location.pathname.endsWith(`/collections/${collection}`)) return
  try {
    sessionStorage.setItem(key(collection), search ? `?${search}` : '')
  } catch {
    // Private browsing without storage: the plain list is used instead.
  }
}

export const rememberedList = (collection: string): string => {
  try {
    return sessionStorage.getItem(key(collection)) ?? ''
  } catch {
    return ''
  }
}
