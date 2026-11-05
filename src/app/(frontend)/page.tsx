import { RenderBlocks } from '@/components/RenderBlocks'
import { getPage, requireStore } from '@/lib/store'
import type { Page, Tenant } from '@/payload-types'

// Used until the store has a page with slug "home".
const defaultHome = (tagline?: string | null): NonNullable<Page['layout']> => [
  { blockType: 'hero', heading: tagline || 'New season arrivals', ctaLabel: 'Shop now', ctaHref: '/products', align: 'left' },
  { blockType: 'categoryList', heading: 'Shop by category' },
  { blockType: 'productGrid', heading: 'Latest', limit: 8, columns: '4' },
]

// The hero text boxes in store settings win over the text saved in the home page's hero block.
// An empty box keeps the block's own text.
const withHeroText = (blocks: NonNullable<Page['layout']>, hero: Tenant['homeHero']): NonNullable<Page['layout']> => {
  const text = (value?: string | null) => value?.trim() || undefined
  let done = false
  return blocks.map((block) => {
    if (done || block.blockType !== 'hero') return block
    done = true
    return {
      ...block,
      eyebrow: text(hero?.eyebrow) ?? block.eyebrow,
      heading: text(hero?.heading) ?? block.heading,
      subheading: text(hero?.subheading) ?? block.subheading,
      ctaLabel: text(hero?.ctaLabel) ?? block.ctaLabel,
      secondaryLabel: text(hero?.secondaryLabel) ?? block.secondaryLabel,
    }
  })
}

export default async function HomePage() {
  const store = await requireStore()
  const page = await getPage(store.id, 'home')
  const blocks = page?.layout?.length ? page.layout : defaultHome(store.tagline)
  return <RenderBlocks blocks={withHeroText(blocks, store.homeHero)} store={store} />
}
