import { RenderBlocks } from '@/components/RenderBlocks'
import { getPage, requireStore } from '@/lib/store'
import type { Page } from '@/payload-types'

// Used until the store has a page with slug "home".
const defaultHome = (tagline?: string | null): Page['layout'] => [
  { blockType: 'hero', heading: tagline || 'New season arrivals', ctaLabel: 'Shop now', ctaHref: '/products', align: 'left' },
  { blockType: 'categoryList', heading: 'Shop by category' },
  { blockType: 'productGrid', heading: 'Latest', limit: 8, columns: '4' },
]

export default async function HomePage() {
  const store = await requireStore()
  const page = await getPage(store.id, 'home')
  return <RenderBlocks blocks={page?.layout?.length ? page.layout : defaultHome(store.tagline)} store={store} />
}
