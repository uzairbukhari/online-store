import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { RenderBlocks } from '@/components/RenderBlocks'
import { getPage, requireStore } from '@/lib/store'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const store = await requireStore()
  const page = await getPage(store.id, (await params).slug)
  return { title: page?.title }
}

export default async function StorePage({ params }: Props) {
  const { slug } = await params
  const store = await requireStore()
  const page = slug === 'home' ? null : await getPage(store.id, slug)
  if (!page) notFound()
  return <RenderBlocks blocks={page.layout} store={store} />
}
