import { isCloudflareWorker } from '@/lib/runtime'

// Extra studio photos of the product from other angles, made with FLUX.2 on Workers AI from one reference photo.
// The reference must be under 512x512, so the admin form shrinks the photo in the browser before upload.

export const IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b'
export const SHOT_VIEWS = [
  { name: 'three-quarter view', prompt: 'three-quarter view, turned about 45 degrees' },
  { name: 'back view', prompt: 'back view, showing the back of the product' },
  { name: 'detail view', prompt: 'close-up of the most characteristic detail (handle, closure or stitching)' },
] as const

export type ShotRunner = (model: string, form: FormData) => Promise<{ image?: string } | null | undefined>

const defaultRunner: ShotRunner = async (model, form) => {
  if (isCloudflareWorker) {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')
    const { env } = await getCloudflareContext({ async: true })
    const ai = (env as unknown as { AI?: { run: (m: string, input: unknown) => Promise<{ image?: string }> } }).AI
    if (!ai) throw new Error('AI binding missing')
    const encoded = new Response(form)
    return ai.run(model, { multipart: { body: encoded.body, contentType: encoded.headers.get('content-type') } })
  }
  const account = process.env.CLOUDFLARE_ACCOUNT_ID
  const token = process.env.CLOUDFLARE_AI_TOKEN || process.env.CLOUDFLARE_API_TOKEN
  if (!account || !token) throw new Error('Workers AI credentials missing')
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
    signal: AbortSignal.timeout(90_000),
  })
  if (!response.ok) throw new Error(`Workers AI returned ${response.status}`)
  return ((await response.json()) as { result?: { image?: string } }).result
}

const shotPrompt = (view: (typeof SHOT_VIEWS)[number], title: string, summary: string) =>
  `The reference image shows one product: ${title}. ${summary}
Create a professional e-commerce photo of this exact product.
Camera: ${view.prompt}, the whole product in frame, centered.
Background: seamless light grey studio backdrop, soft even lighting, gentle floor shadow. Portrait 4:5.
Match the reference exactly: color, material texture, shape, hardware, stitching and proportions. Do not add or remove design details.
No people, text, logos, labels, props or other objects.`

// Returns the shots that worked; a failed view is skipped so the product itself is never held back.
export const generateExtraShots = async (
  input: { reference: { data: Uint8Array; mimeType: string }; title: string; summary: string },
  options: { run?: ShotRunner; views?: readonly (typeof SHOT_VIEWS)[number][] } = {},
): Promise<{ view: string; data: Buffer }[]> => {
  const run = options.run ?? defaultRunner
  type Shot = { view: string; data: Buffer }
  const results = await Promise.all(
    (options.views ?? SHOT_VIEWS).map(async (view): Promise<Shot | null> => {
      try {
        const form = new FormData()
        form.append('prompt', shotPrompt(view, input.title, input.summary))
        form.append('width', '960')
        form.append('height', '1200')
        form.append('input_image_0', new Blob([new Uint8Array(input.reference.data)], { type: input.reference.mimeType }), 'reference.png')
        const output = await run(process.env.CLOUDFLARE_IMAGE_MODEL ?? IMAGE_MODEL, form)
        return output?.image ? { view: view.name, data: Buffer.from(output.image, 'base64') } : null
      } catch {
        return null
      }
    }),
  )
  return results.filter((shot): shot is Shot => shot !== null)
}
