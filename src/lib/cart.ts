import type { CartSnapshot } from '@/app/(frontend)/cart/actions'

export type CartItem = {
  productId: number
  slug: string
  title: string
  price: number
  image?: string | null
  size?: string | null
  color?: string | null
  quantity: number
  // Units left when last checked; null or missing means unlimited.
  stock?: number | null
  // The product or this option can no longer be bought.
  unavailable?: boolean
}

export const MAX_QTY = 20

export const cartKey = (item: Pick<CartItem, 'productId' | 'size' | 'color'>) =>
  `${item.productId}|${item.size ?? ''}|${item.color ?? ''}`

// Most units this line can hold: stock is shared by every size and color of a product.
export const maxQuantity = (items: CartItem[], item: Pick<CartItem, 'productId' | 'size' | 'color' | 'stock'>): number => {
  if (typeof item.stock !== 'number') return MAX_QTY
  const key = cartKey(item)
  const others = items.reduce((sum, line) => (line.productId === item.productId && cartKey(line) !== key ? sum + line.quantity : sum), 0)
  return Math.max(0, Math.min(MAX_QTY, item.stock - others))
}

// Brings saved cart lines in line with the store, and says in plain words what changed.
export const reconcileCart = (items: CartItem[], snapshot: CartSnapshot[]): { items: CartItem[]; notices: string[] } => {
  const products = new Map(snapshot.map((product) => [product.id, product]))
  const left = new Map(snapshot.map((product) => [product.id, product.stock]))
  const notices: string[] = []

  const next = items.map((item): CartItem => {
    const product = products.get(item.productId)
    const optionGone =
      product && ((product.sizes.length > 0 && !product.sizes.includes(item.size ?? '')) || (product.colors.length > 0 && !product.colors.includes(item.color ?? '')))
    const stock = left.get(item.productId) ?? null
    if (!product || optionGone || stock === 0) {
      if (!item.unavailable) notices.push(`${item.title} is no longer available`)
      return { ...item, stock: product?.stock ?? null, unavailable: true }
    }
    const quantity = stock === null ? item.quantity : Math.min(item.quantity, stock)
    if (stock !== null) left.set(item.productId, stock - quantity)
    if (quantity < item.quantity) notices.push(`Only ${product.stock} of ${product.title} left, so we updated the quantity`)
    if (product.price !== item.price) notices.push(`The price of ${product.title} has changed`)
    return {
      ...item,
      slug: product.slug || item.slug,
      title: product.title,
      price: product.price,
      image: item.image ?? product.image,
      stock: product.stock,
      quantity,
      unavailable: undefined,
    }
  })
  return { items: next, notices }
}
