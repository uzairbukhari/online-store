import type { CollectionBeforeValidateHook } from 'payload'

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// Fills `slug` from `sourceField` when missing, so Claude/MCP only needs to send a title.
export const autoSlug =
  (sourceField: string): CollectionBeforeValidateHook =>
  ({ data }) => {
    if (data && !data.slug && typeof data[sourceField] === 'string') {
      data.slug = slugify(data[sourceField])
    }
    return data
  }
