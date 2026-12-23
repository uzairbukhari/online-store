import type { Metadata } from 'next'
import Link from 'next/link'

import { ProductGrid } from '@/components/shop/ProductCard'
import { ShopShell } from '@/components/shop/ShopShell'
import { countFilters, parseShopParams, SORTS, type ShopParams } from '@/lib/shopQuery'
import { getCategories, getProducts, getShopFacets, matchOptions, requireStore } from '@/lib/store'

type Props = { searchParams: Promise<ShopParams> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category, search } = parseShopParams(await searchParams)
  const store = await requireStore()
  const active = category ? (await getCategories(store.id)).find(({ slug }) => slug === category) : undefined
  return {
    title: active?.title ?? (search ? `Results for “${search}”` : 'Shop'),
    description: active?.description?.slice(0, 160) || undefined,
    // Filtered and sorted views are the same page to a search engine.
    alternates: { canonical: active ? `/products?category=${active.slug}` : '/products' },
    robots: search ? { index: false } : undefined,
  }
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams
  const { category, search, sort, page, filters } = parseShopParams(params)
  const store = await requireStore()
  const categories = await getCategories(store.id)
  const active = categories.find(({ slug }) => slug === category)
  const query = { categoryId: active?.id, search }

  const options = getShopFacets(store.id, query)
  // Only a size or color filter has to wait for the options; everything else loads side by side.
  const picked = async () => {
    if (!filters.sizes?.length && !filters.colors?.length) return filters
    const { sizes, colors } = await options
    return { ...filters, sizes: matchOptions(filters.sizes, sizes), colors: matchOptions(filters.colors, colors) }
  }
  const [result, facets] = await Promise.all([
    picked().then((matched) => getProducts({ tenantId: store.id, ...query, filters: matched, sort: SORTS[sort].value, page })),
    options,
  ])

  const pageHref = (target: number) => {
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) for (const item of [value ?? []].flat()) next.append(key, item)
    if (target > 1) next.set('page', String(target))
    else next.delete('page')
    return next.size ? `/products?${next}` : '/products'
  }

  return (
    <div className="container-store py-8 sm:py-12">
      <h1 className="text-[clamp(2.25rem,1.4rem+4vw,4.5rem)] leading-none">{active?.title ?? (search ? 'Search results' : 'Shop all')}</h1>
      {active?.description && <p className="mt-4 max-w-2xl text-muted">{active.description}</p>}

      <ShopShell
        categories={categories.map(({ title, slug }) => ({ title, slug }))}
        category={active?.slug ?? undefined}
        search={search}
        sort={sort}
        filters={filters}
        facets={facets}
        total={result.totalDocs}
      >
        {result.docs.length ? (
          <ProductGrid products={result.docs} store={store} eager={4} />
        ) : (
          <div className="py-16 text-center">
            <p className="font-heading text-2xl">{search || countFilters(filters) ? 'Nothing matches that yet' : 'New pieces are on their way'}</p>
            <p className="mx-auto mt-2 max-w-sm text-muted">
              {countFilters(filters) ? 'Try removing a filter.' : search ? 'Check the spelling, or try a shorter word.' : 'Check back soon.'}
            </p>
            {(search || active || countFilters(filters) > 0) && (
              <Link href="/products" className="btn mt-6">
                See everything
              </Link>
            )}
          </div>
        )}
        {result.totalPages > 1 && (
          <nav className="mt-14 flex items-center justify-center gap-3 text-sm" aria-label="Pages">
            {result.hasPrevPage && (
              <Link className="btn-outline" rel="prev" href={pageHref(page - 1)}>
                Previous
              </Link>
            )}
            <span className="num px-2 text-muted">
              Page {page} of {result.totalPages}
            </span>
            {result.hasNextPage && (
              <Link className="btn-outline" rel="next" href={pageHref(page + 1)}>
                Next
              </Link>
            )}
          </nav>
        )}
      </ShopShell>
    </div>
  )
}
