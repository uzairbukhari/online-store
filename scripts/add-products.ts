// Adds products described in a JSON file to a store, uploading their local images first:
//   npm run add:products -- path/to/products.json
//
// File format:
// {
//   "store": "libaas",
//   "products": [{
//     "title": "Lilac Whisper Embroidered Suit",
//     "category": "Casual",                    // created in the store if missing
//     "price": 30,                             // in the store's currency
//     "compareAtPrice": 45,                    // optional
//     "stock": 10,                             // optional, empty means unlimited
//     "status": "published",                   // optional, default "draft"
//     "featured": false,                       // optional
//     "sizes": ["S", "L", "XL"],
//     "colors": [{ "name": "Black", "hex": "#000000", "image": { "path": "lilac-black.jpg", "alt": "..." } }], // image optional
//     "attributes": [{ "name": "Fabric", "value": "Cotton" }],
//     "description": "Paragraphs separated by blank lines",
//     "images": [{ "path": "lilac-front.jpg", "alt": "Lilac suit, front view" }] // relative to the JSON file
//   }]
// }
// Safe to re-run: products whose title already exists in the store are skipped.
// With UPDATE_IMAGES=1 (or --update-images), an existing product's images are replaced by the file's images instead;
// nothing else about it changes.
import fs from 'fs'
import path from 'path'
import { getPayload, type Where } from 'payload'

import config from '../src/payload.config'

type ProductInput = {
  title: string
  category?: string
  price: number
  compareAtPrice?: number
  stock?: number
  status?: 'draft' | 'published'
  featured?: boolean
  sizes?: string[]
  colors?: { name: string; hex?: string; image?: { path: string; alt: string } }[]
  attributes?: { name: string; value: string }[]
  description?: string
  images?: { path: string; alt: string }[]
}

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

// `payload run` keeps its own arguments in argv, so look for the .json one.
const file = process.argv.slice(2).find((arg) => arg.endsWith('.json'))
if (!file) {
  console.error('Usage: npm run add:products -- path/to/products.json')
  process.exit(1)
}

const manifest = JSON.parse(fs.readFileSync(file, 'utf8')) as { store: string; products: ProductInput[] }
const baseDir = path.dirname(path.resolve(file))
// `payload run` drops unknown flags, so UPDATE_IMAGES=1 works too.
const updateImages = process.argv.includes('--update-images') || process.env.UPDATE_IMAGES === '1'

const payload = await getPayload({ config })

const { docs } = await payload.find({ collection: 'tenants', where: { slug: { equals: manifest.store } }, limit: 1 })
const tenant = docs[0]
if (!tenant) throw new Error(`No store with short name "${manifest.store}"`)

const scoped = (title: string): Where => ({ and: [{ tenant: { equals: tenant.id } }, { title: { equals: title } }] })

const categoryId = async (title: string) => {
  const existing = await payload.find({ collection: 'categories', where: scoped(title), limit: 1 })
  return (existing.docs[0] ?? (await payload.create({ collection: 'categories', data: { title, tenant: tenant.id } }))).id
}

for (const product of manifest.products) {
  const existing = await payload.find({ collection: 'products', where: scoped(product.title), limit: 1 })
  if (existing.docs.length && !updateImages) {
    payload.logger.info(`Skipped "${product.title}" (already exists, ID ${existing.docs[0].id})`)
    continue
  }

  const upload = async (image: { path: string; alt: string }) => {
    const filePath = path.resolve(baseDir, image.path)
    const mimetype = MIME_TYPES[path.extname(filePath).toLowerCase()]
    if (!mimetype) throw new Error(`Unsupported image type: ${image.path}`)
    const data = fs.readFileSync(filePath)
    const media = await payload.create({
      collection: 'media',
      data: { alt: image.alt, tenant: tenant.id },
      file: { data, mimetype, name: path.basename(filePath), size: data.byteLength },
    })
    return media.id
  }

  const imageIds: number[] = []
  for (const image of product.images ?? []) imageIds.push(await upload(image))

  if (existing.docs.length) {
    const { id } = existing.docs[0]
    await payload.update({ collection: 'products', id, data: { images: imageIds } })
    payload.logger.info(`Replaced images of "${product.title}" (ID ${id}, ${imageIds.length} images)`)
    continue
  }

  const colors = []
  for (const { image, ...color } of product.colors ?? []) {
    colors.push({ ...color, image: image ? await upload(image) : undefined })
  }

  const doc = await payload.create({
    collection: 'products',
    data: {
      tenant: tenant.id,
      title: product.title,
      status: product.status ?? 'draft',
      featured: product.featured ?? false,
      category: product.category ? await categoryId(product.category) : undefined,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stock: product.stock,
      images: imageIds,
      sizes: product.sizes?.map((value) => ({ value })),
      colors,
      attributes: product.attributes,
    },
  })
  payload.logger.info(`Added "${doc.title}" (ID ${doc.id}, /products/${doc.slug}, ${imageIds.length} images)`)
}

process.exit(0)
