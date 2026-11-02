import type { Payload } from 'payload'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { generateProductEndpoint } from '@/endpoints/generateProduct'
import { generateExtraShots } from '@/lib/ai/generateShots'
import { generateProductDraft, GenerationError, looksLikeReplica, normalizePrices } from '@/lib/ai/generateProduct'
import type { Tenant, User } from '@/payload-types'
import { getTestPayload, unique } from './helpers'

let payload: Payload
let store: Tenant
let otherStore: Tenant
let editor: User

const PNG = Uint8Array.from(
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
)

const draftInput = {
  brand_violation: { flagged: false, reason: '' },
  title: 'Cognac Dome Tote',
  description: 'A tote made to be carried everywhere.\n\nSoft grained leather with a rounded top handle.\n\nWear it to work or the weekend.',
  category: 'Totes',
  price: 250,
  compareAtPrice: 320,
  stock: 10,
  sizes: [],
  colors: [{ name: 'Cognac', hex: '#A8643A' }],
  attributes: [{ name: 'Style', value: 'Tote' }],
  imageAlt: 'Cognac tote bag',
}

const mockAi = (input: unknown) => {
  const fetchMock = vi.fn(async () => Response.json({ result: { response: input } }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const call = async (user: User | null, fields: Record<string, string | Blob>) => {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  const req = { user, payload, headers: new Headers(), formData: async () => form } as never
  return generateProductEndpoint.handler(req) as Promise<Response>
}

const photo = () => new Blob([PNG], { type: 'image/png' })

describe('generate product with AI', () => {
  beforeAll(async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct'
    process.env.CLOUDFLARE_AI_TOKEN = 'token'
    payload = await getTestPayload()
    const make = (name: string) =>
      payload.create({ collection: 'tenants', data: { name, slug: unique('ai'), currency: 'AED' } }) as Promise<Tenant>
    store = await make('AI Store')
    otherStore = await make('Other Store')
    await payload.create({ collection: 'categories', data: { title: 'Totes', tenant: store.id } })
    editor = (await payload.create({
      collection: 'users',
      data: { email: `${unique('ed')}@example.com`, password: 'local-test-password', roles: ['store-admin'], tenants: [{ tenant: store.id }] },
    })) as User
  })

  afterEach(() => vi.unstubAllGlobals())

  it('detects replica wording in the notes', () => {
    expect(looksLikeReplica('first copy of a Gucci bag')).toBe(true)
    expect(looksLikeReplica('AAA copy, 250')).toBe(true)
    expect(looksLikeReplica('Replica Louis Vuitton')).toBe(true)
    expect(looksLikeReplica('Handmade leather tote, 250 AED, cognac')).toBe(false)
  })

  it('creates a draft product in the editor\'s store', async () => {
    const fetchMock = mockAi(draftInput)
    const response = await call(editor, { image: photo(), notes: 'Price 250, sale from 320', tenant: String(store.id) })
    expect(response.status).toBe(201)
    const { id } = await response.json()
    const product = await payload.findByID({ collection: 'products', id, depth: 0 })
    expect(product).toMatchObject({ title: 'Cognac Dome Tote', status: 'draft', price: 250, compareAtPrice: 320, stock: 10 })
    expect(product.images).toHaveLength(1)
    expect(typeof product.category).toBe('number')
    expect(product.colors?.[0]).toMatchObject({ name: 'Cognac', hex: '#A8643A' })
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body)
    expect(sent.response_format.type).toBe('json_schema')
    expect(sent.messages[1].content[0].image_url.url).toMatch(/^data:image\/png;base64,/)
  })

  it('does not let an editor add products to another store', async () => {
    const fetchMock = mockAi(draftInput)
    const response = await call(editor, { image: photo(), notes: 'Price 250', tenant: String(otherStore.id) })
    expect(response.status).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('requires sign-in, a photo and details', async () => {
    expect((await call(null, { image: photo(), notes: 'x' })).status).toBe(401)
    expect((await call(editor, { notes: 'x', tenant: String(store.id) })).status).toBe(400)
    expect((await call(editor, { image: photo(), notes: ' ', tenant: String(store.id) })).status).toBe(400)
  })

  it('refuses replica notes before calling the AI or storing anything', async () => {
    const fetchMock = mockAi(draftInput)
    const before = await payload.count({ collection: 'media' })
    const response = await call(editor, { image: photo(), notes: 'first copy of a designer bag, 250', tenant: String(store.id) })
    expect(response.status).toBe(422)
    expect((await response.json()).code).toBe('counterfeit')
    expect(fetchMock).not.toHaveBeenCalled()
    expect((await payload.count({ collection: 'media' })).totalDocs).toBe(before.totalDocs)
  })

  it('refuses when the AI flags a branded imitation and stores nothing', async () => {
    mockAi({ ...draftInput, brand_violation: { flagged: true, reason: 'Shows another brand\'s monogram' } })
    const before = await payload.count({ collection: 'products' })
    const response = await call(editor, { image: photo(), notes: 'Brown monogram bag, 250', tenant: String(store.id) })
    expect(response.status).toBe(422)
    expect((await response.json()).code).toBe('counterfeit')
    expect((await payload.count({ collection: 'products' })).totalDocs).toBe(before.totalDocs)
  })

  it('maps "price 100, sale price 75" to price 75 and was price 100', () => {
    const draft = { ...draftInput, price: 100, compareAtPrice: 75 } as never
    expect(normalizePrices(draft)).toMatchObject({ price: 75, compareAtPrice: 100 })
    expect(normalizePrices({ ...draftInput, price: 75, compareAtPrice: 75 } as never).compareAtPrice).toBeNull()
  })

  it('asks again when the first answer has no description, colors or details', async () => {
    const thin = { ...draftInput, description: '', colors: [], attributes: [] }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ result: { response: thin } }))
      .mockResolvedValueOnce(Response.json({ result: { response: draftInput } }))
    vi.stubGlobal('fetch', fetchMock)
    const input = { image: { data: PNG, mimeType: 'image/png' as const }, notes: 'x', storeName: 'S', currency: 'AED', categories: [], existingTitles: [] }
    const result = await generateProductDraft(input)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(result.colors).toHaveLength(1)
    expect(result.attributes).toHaveLength(1)
  })

  it('adds extra angle photos when a reference is sent, skipping views that fail', async () => {
    const png = Buffer.from(PNG).toString('base64')
    const run = vi.fn().mockResolvedValueOnce({ image: png }).mockRejectedValueOnce(new Error('quota')).mockResolvedValueOnce({ image: png })
    const shots = await generateExtraShots({ reference: { data: PNG, mimeType: 'image/png' }, title: 'Tote', summary: 'A tote.' }, { run })
    expect(shots.map((s) => s.view)).toEqual(['three-quarter view', 'detail view'])

    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      String(url).includes('/ai/run/@cf/black-forest-labs') ? Response.json({ result: { image: png } }) : Response.json({ result: { response: draftInput } })))
    const response = await call(editor, { image: photo(), notes: 'Price 250', tenant: String(store.id), reference: photo(), extraPhotos: '1' })
    expect(response.status).toBe(201)
    const body = await response.json()
    expect(body.extraPhotos).toBe(3)
    expect((await payload.findByID({ collection: 'products', id: body.id, depth: 0 })).images).toHaveLength(4)
  })

  it('reports missing configuration and bad AI output', async () => {
    const input = { image: { data: PNG, mimeType: 'image/png' as const }, notes: 'x', storeName: 'S', currency: 'AED', categories: [], existingTitles: [] }
    delete process.env.CLOUDFLARE_AI_TOKEN
    await expect(generateProductDraft(input)).rejects.toMatchObject({ code: 'not_configured' })
    process.env.CLOUDFLARE_AI_TOKEN = 'token'
    mockAi({ nonsense: true })
    await expect(generateProductDraft(input)).rejects.toBeInstanceOf(GenerationError)
  })
})
