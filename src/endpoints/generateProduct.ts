import type { Endpoint, PayloadRequest } from 'payload'

import { currentStore } from '@/components/admin/lib/currentStore'
import { canEditStore } from '@/lib/tenant'
import {
  generateProductDraft,
  GenerationError,
  IMAGE_TYPES,
  looksLikeReplica,
  COUNTERFEIT_MESSAGE,
  MAX_IMAGE_BYTES,
  type ImageType,
} from '@/lib/ai/generateProduct'
import { generateExtraShots } from '@/lib/ai/generateShots'
import type { Tenant, User } from '@/payload-types'

const json = (body: Record<string, unknown>, status: number) => Response.json(body, { status })

const extension: Record<ImageType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

// POST /api/products/generate  (multipart: image, notes, optional tenant)
// Creates a draft product for one store the signed-in user can edit.
export const generateProductEndpoint: Endpoint = {
  path: '/generate',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    const user = req.user as User | null
    if (!user || !('email' in user)) return json({ error: 'Sign in to the admin panel first.' }, 401)

    let form: FormData
    try {
      form = await req.formData!()
    } catch {
      return json({ error: 'Send the photo and details as a form.' }, 400)
    }
    const image = form.get('image')
    const notes = String(form.get('notes') ?? '').trim()
    if (!(image instanceof Blob) || image.size === 0) return json({ error: 'Add a product photo.' }, 400)
    if (!IMAGE_TYPES.includes(image.type as ImageType)) return json({ error: 'Use a JPEG, PNG, WebP or GIF photo.' }, 400)
    if (image.size > MAX_IMAGE_BYTES) return json({ error: 'The photo must be 5 MB or smaller.' }, 400)
    if (!notes) return json({ error: 'Describe the product (price, sizes, colors, anything else).' }, 400)

    // Refuse replicas before spending an API call or storing anything.
    if (looksLikeReplica(notes)) return json({ error: COUNTERFEIT_MESSAGE, code: 'counterfeit' }, 422)

    // Store: the one named in the form, else the one picked in the admin. Always checked against the user's stores.
    const requested = Number(form.get('tenant'))
    const store: Tenant | null =
      Number.isInteger(requested) && requested > 0
        ? await req.payload.findByID({ collection: 'tenants', id: requested, depth: 0, overrideAccess: true }).catch(() => null)
        : await currentStore(req.payload, user, req.headers)
    if (!store) return json({ error: 'Pick a store first.' }, 400)
    if (!canEditStore(user, store.id)) return json({ error: 'You cannot add products to this store.' }, 403)

    const scope = { tenant: { equals: store.id } }
    const [categories, products] = await Promise.all([
      req.payload.find({ collection: 'categories', where: scope, limit: 200, depth: 0, pagination: false, overrideAccess: true }),
      req.payload.find({ collection: 'products', where: scope, limit: 500, depth: 0, pagination: false, select: { title: true }, overrideAccess: true }),
    ])

    const data = new Uint8Array(await image.arrayBuffer())
    try {
      const draft = await generateProductDraft({
        image: { data, mimeType: image.type as ImageType },
        notes,
        storeName: store.name,
        currency: store.currency ?? 'USD',
        categories: categories.docs.map((c) => c.title),
        existingTitles: products.docs.map((p) => p.title),
      })

      const media = await req.payload.create({
        collection: 'media',
        data: { alt: draft.imageAlt || draft.title, tenant: store.id },
        file: { data: Buffer.from(data), mimetype: image.type, name: `ai-product-${Date.now()}.${extension[image.type as ImageType]}`, size: data.byteLength },
        user,
        overrideAccess: false,
      })

      // Optional extra angles, made from the small reference copy the form sends. Never blocks the draft.
      const reference = form.get('reference')
      const imageIds: number[] = [media.id]
      if (form.get('extraPhotos') === '1' && reference instanceof Blob && reference.size > 0 && reference.size <= 1024 * 1024) {
        const shots = await generateExtraShots({
          reference: { data: new Uint8Array(await reference.arrayBuffer()), mimeType: reference.type || 'image/png' },
          title: draft.title,
          summary: draft.description.split('\n\n')[0] ?? '',
        })
        for (const shot of shots) {
          const extra = await req.payload.create({
            collection: 'media',
            data: { alt: `${draft.title}, ${shot.view}`, tenant: store.id },
            file: { data: shot.data, mimetype: 'image/png', name: `ai-product-${Date.now()}-${shot.view.replace(/\W+/g, '-')}.png`, size: shot.data.byteLength },
            user,
            overrideAccess: false,
          })
          imageIds.push(extra.id)
        }
      }

      const category = categories.docs.find((c) => c.title.toLowerCase() === draft.category?.toLowerCase())
      const price = draft.price ?? 0
      const product = await req.payload.create({
        collection: 'products',
        data: {
          tenant: store.id,
          title: draft.title,
          status: 'draft',
          description: draft.description,
          category: category?.id,
          price,
          compareAtPrice: draft.compareAtPrice ?? undefined,
          stock: draft.stock ?? undefined,
          images: imageIds,
          sizes: draft.sizes.map((value) => ({ value })),
          colors: draft.colors.map(({ name, hex }) => ({ name, hex: hex ?? undefined })),
          attributes: draft.attributes,
        },
        user,
        overrideAccess: false,
      })

      return json({ id: product.id, title: product.title, priceMissing: draft.price == null, extraPhotos: imageIds.length - 1 }, 201)
    } catch (error) {
      if (error instanceof GenerationError) return json({ error: error.message, code: error.code }, error.status)
      req.payload.logger.error({ err: error, msg: 'Generate product failed' })
      return json({ error: 'Could not create the product.' }, 500)
    }
  },
}
