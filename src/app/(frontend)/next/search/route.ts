import { mediaOf } from '@/lib/media'
import { getCategories, getProducts, getStore } from '@/lib/store'

// Suggestions for the search panel. The store comes from the request host, like every page.
export async function GET(request: Request) {
  const store = await getStore()
  if (!store) return Response.json({ products: [], categories: [], total: 0 }, { status: 404 })

  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) ?? ''
  if (query.length < 2) return Response.json({ products: [], categories: [], total: 0 })

  const [result, categories] = await Promise.all([getProducts({ tenantId: store.id, search: query, limit: 6 }), getCategories(store.id)])
  const needle = query.toLowerCase()
  return Response.json(
    {
      total: result.totalDocs,
      products: result.docs.map((product) => {
        const image = mediaOf(product.images?.[0])
        return {
          id: product.id,
          slug: product.slug,
          title: product.title,
          price: product.price,
          was: product.compareAtPrice ?? null,
          soldOut: product.stock === 0,
          image: image?.sizes?.thumbnail?.url ?? image?.url ?? null,
        }
      }),
      categories: categories
        .filter((category) => category.title.toLowerCase().includes(needle))
        .slice(0, 4)
        .map(({ title, slug }) => ({ title, slug })),
    },
    { headers: { 'Cache-Control': 'private, max-age=30' } },
  )
}
