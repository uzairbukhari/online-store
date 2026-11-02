import { isCloudflareWorker } from '@/lib/runtime'

// Extra studio photos of the product from other angles, made with FLUX.2 on Workers AI from one reference photo.
// The reference must be under 512x512, so the admin form shrinks the photo in the browser before upload.

export const IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b'
export const SHOT_VIEWS = [
  {
    name: 'side view',
    prompt:
      'SIDE PROFILE: the camera is level with the product and exactly 90 degrees to its left, so only the narrow side is visible and the product looks thin, showing its depth and the side seam.',
  },
  {
    name: 'back view',
    prompt:
      'BACK: the camera is directly behind the product, showing its rear panel. The rear is usually plainer than the front: continue the same material and color and add no front-only features.',
  },
  {
    name: 'top-down view',
    prompt:
      'HIGH ANGLE: the camera looks down from above at about 60 degrees onto the top opening, closure and handles, with the product resting on the backdrop.',
  },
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
IMPORTANT: this must be a clearly DIFFERENT camera angle from the reference. Do not copy the reference's viewpoint or pose.
${view.prompt}
The whole product is in frame, centered.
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
        form.append('seed', String(Math.floor(Math.random() * 1_000_000)))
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
