import type { Metadata } from 'next'
import Link from 'next/link'

import { ProductGrid } from '@/components/ProductCard'
import { getCategories, getProducts, requireStore } from '@/lib/store'

export const metadata: Metadata = { title: 'Shop' }

const SORTS: Record<string, { label: string; value: string }> = {
  new: { label: 'Newest', value: '-createdAt' },
  'price-asc': { label: 'Price: low to high', value: 'price' },
  'price-desc': { label: 'Price: high to low', value: '-price' },
}

type Props = { searchParams: Promise<{ category?: string; q?: string; sort?: string; page?: string }> }

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams
  const store = await requireStore()
  const categories = await getCategories(store.id)
  const active = categories.find((category) => category.slug === params.category)
  const sortKey = params.sort && SORTS[params.sort] ? params.sort : 'new'
  const page = Math.max(1, Number(params.page) || 1)
  const search = params.q?.trim().slice(0, 100) || undefined

  const result = await getProducts({
    tenantId: store.id,
    categoryId: active?.id,
    search,
    sort: SORTS[sortKey].value,
    page,
  })

  const href = (overrides: Record<string, string | undefined>) => {
    const query = new URLSearchParams()
    const merged = { category: active?.slug, q: search, sort: sortKey === 'new' ? undefined : sortKey, ...overrides }
    for (const [key, value] of Object.entries(merged)) if (value) query.set(key, value)
    const qs = query.toString()
    return qs ? `/products?${qs}` : '/products'
  }

  return (
    <div className="container-store py-10">
      <p className="eyebrow mb-3">{result.totalDocs} {result.totalDocs === 1 ? 'piece' : 'pieces'}</p>
      <h1 className="text-5xl sm:text-7xl">{active?.title ?? (search ? `Results for “${search}”` : 'Shop all')}</h1>
      {active?.description && <p className="mt-2 max-w-2xl text-muted">{active.description}</p>}

      <div className="mt-8 flex flex-col gap-4 border-b border-line pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          <Link
            href={href({ category: undefined, page: undefined })}
            className="chip"
            aria-current={!active ? 'page' : undefined}
          >
            All
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={href({ category: category.slug ?? undefined, page: undefined })}
              className="chip"
              aria-current={active?.id === category.id ? 'page' : undefined}
            >
              {category.title}
            </Link>
          ))}
        </div>
        <form action="/products" className="flex gap-2">
          {active && <input type="hidden" name="category" value={active.slug ?? ''} />}
          <input name="q" defaultValue={search} placeholder="Search" className="input w-full lg:w-56" aria-label="Search products" />
          <select name="sort" defaultValue={sortKey} className="input w-auto" aria-label="Sort">
            {Object.entries(SORTS).map(([key, sort]) => (
              <option key={key} value={key}>
                {sort.label}
              </option>
            ))}
          </select>
          <button className="btn-outline" type="submit">
            Go
          </button>
        </form>
      </div>

      <div className="mt-10">
        <ProductGrid products={result.docs} store={store} />
      </div>

      {result.totalPages > 1 && (
        <nav className="mt-12 flex justify-center gap-3 text-sm">
          {result.hasPrevPage && (
            <Link className="btn-outline" href={href({ page: String(page - 1) })}>
              Previous
            </Link>
          )}
          <span className="self-center text-muted">
            Page {page} of {result.totalPages}
          </span>
          {result.hasNextPage && (
            <Link className="btn-outline" href={href({ page: String(page + 1) })}>
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
