// Generates product shots of an outfit from one photo: first a clean cut-out of the
// outfit, then one mannequin shot per view.
//   npm run generate:angles -- <photo> <output folder> [--views front,three-quarter,back] [--notes "details"] [--subject]
// With --subject the woman in the photo is shown from each view instead of a mannequin, and no cut-out is made.
// With --recolor it instead makes one copy of the photo per color, e.g. --recolor "Lilac:#9b7fb0,Green:#b5b56e",
// saved as <name>-<color>.jpg for the product's per-color photos. Color names must not contain "," or ":".
//
// Providers (IMAGE_PROVIDER in .env.local):
//   cloudflare (default)  Workers AI FLUX.2, free daily allowance. Needs CLOUDFLARE_ACCOUNT_ID and
//                         CLOUDFLARE_AI_TOKEN, else CLOUDFLARE_API_TOKEN (needs Workers AI permission). CLOUDFLARE_IMAGE_MODEL overrides
//                         the model, e.g. @cf/black-forest-labs/flux-2-klein-9b for more detail.
//   gemini                Gemini image model, paid. Needs GEMINI_API_KEY; GEMINI_IMAGE_MODEL overrides the model.
// Output: <name>-cutout.jpg and <name>-<view>.jpg, 1200x1500 JPEG.
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

import { matchColor } from './match-color'

type Image = { mimeType: string; data: Buffer }

const PROVIDER = process.env.IMAGE_PROVIDER || 'cloudflare'

const VIEWS: Record<string, string> = {
  front: 'front view, facing the camera straight on',
  'three-quarter': 'three-quarter view, turned about 45 degrees to its left',
  side: 'side profile view, turned 90 degrees',
  back: 'back view, showing the back of the outfit',
}

// The photos only show the front, so the back must not copy the front's neckline embroidery.
const BACK_RULE = `This is the BACK of the garment: plain fabric in the same color, with no neckline embroidery panel, placket or buttons.
Only borders that run along the hem, side slits or sleeve cuffs may show from behind.`

const CUTOUT_PROMPT = `Extract only the outfit from this photo (the shirt or kurta, plus trousers or dupatta if present).
Show it as a clean e-commerce product photo, laid out neatly and fully visible, on a pure white background.
Remove everything else: mannequin, hanger, flowers, grass, walls, furniture, signs, logos, watermarks and app buttons.
Keep the exact color, fabric texture, embroidery pattern and placement, trims, lace, buttons, length and cut.
Do not add, remove or invent any design detail.`

const viewPrompt = (view: string, notes: string) => `The reference images show one outfit: the original photo and a clean cut-out of it.
Create a professional e-commerce photo of this exact outfit worn by a plain white, faceless FEMALE mannequin with a slim feminine figure, narrow shoulders, a defined waist and arms.
Camera: ${VIEWS[view]}, full outfit from neckline to hem and trouser bottoms in frame, centered.
Background: seamless light grey studio backdrop, soft even lighting, gentle floor shadow. Portrait 4:5.
Match the reference exactly: fabric color, texture, embroidery motifs and where they sit, borders, lace, buttons, neckline, sleeve length, slits and trouser style.
${notes ? `Outfit details: ${notes}\n` : ''}Where the reference does not show a part (for example the back), continue the same plain fabric and color; only add embroidery where the reference shows it carries on.
${view === 'back' ? `${BACK_RULE}\n` : ''}No people, faces, text, logos, props or extra garments.`

// With --subject: the woman already wearing the outfit in the photo turns to each view, instead of a mannequin.
const subjectPrompt = (view: string, notes: string) => `The reference image shows a woman wearing one outfit.
Create a professional fashion photo of this SAME woman (same face, hair, skin tone and build) wearing this exact outfit.
Camera: ${VIEWS[view]}, full body from head to feet in frame, centered, natural relaxed standing pose with arms by her sides.
Background: the same setting and lighting as the reference photo. Portrait 4:5.
Match the outfit exactly: fabric color, texture, embroidery motifs and where they sit, borders, lace, buttons, neckline, sleeve length, slits, trouser style and dupatta.
${notes ? `Outfit details: ${notes}\n` : ''}Where the reference does not show a part (for example the back), continue the same plain fabric and color; only add embroidery where the reference shows it carries on.
${view === 'back' ? `${BACK_RULE}\n` : ''}Only this one woman. No handbags, props, text, logos or extra garments.`

const recolorPrompt =(color: string, hex: string) => `Recolor the outfit in this photo to ${color}${hex ? ` (${hex})` : ''}.
Change only the main fabric color of the kurta, trousers and dupatta. Keep the embroidery, thread work, borders and trims in their original colors.
Keep everything else exactly the same: pose, framing, background, lighting, fabric texture, folds, pattern placement, cut and length.`

const cloudflareToken = () => process.env.CLOUDFLARE_AI_TOKEN || process.env.CLOUDFLARE_API_TOKEN

// FLUX.2 on Workers AI: up to 4 reference images, each under 512x512.
const generateCloudflare = async (prompt: string, images: Image[]): Promise<Buffer> => {
  const model = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b'
  const form = new FormData()
  form.append('prompt', prompt)
  form.append('width', '960')
  form.append('height', '1200')
  for (const [index, image] of images.entries()) {
    const small = await sharp(image.data).resize(408, 510, { fit: 'inside' }).png().toBuffer()
    form.append(`input_image_${index}`, new Blob([new Uint8Array(small)], { type: 'image/png' }), `input_${index}.png`)
  }
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${model}`,
    { method: 'POST', headers: { Authorization: `Bearer ${cloudflareToken()}` }, body: form },
  )
  const body = await response.json()
  if (!response.ok || !body.result?.image) {
    const message = body.errors?.map((error: { message: string }) => error.message).join('; ') || JSON.stringify(body)
    throw new Error(`Cloudflare ${response.status}: ${message}`)
  }
  return Buffer.from(body.result.image, 'base64')
}

type GeminiPart = { text?: string; inlineData?: { mimeType: string; data: string } }

const generateGemini = async (prompt: string, images: Image[]): Promise<Buffer> => {
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image'
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            ...images.map((image) => ({ inlineData: { mimeType: image.mimeType, data: image.data.toString('base64') } })),
            { text: prompt },
          ],
        },
      ],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '4:5' } },
    }),
  })
  const body = await response.json()
  if (!response.ok) throw new Error(`Gemini ${response.status}: ${body.error?.message ?? JSON.stringify(body)}`)

  const parts: GeminiPart[] = body.candidates?.[0]?.content?.parts ?? []
  const image = parts.find((part) => part.inlineData?.data)
  if (!image) {
    const reason = body.candidates?.[0]?.finishReason ?? body.promptFeedback?.blockReason ?? 'unknown'
    const text = parts.map((part) => part.text).filter(Boolean).join(' ')
    throw new Error(`No image returned (reason: ${reason})${text ? `: ${text}` : ''}`)
  }
  return Buffer.from(image.inlineData!.data, 'base64')
}

const PROVIDERS: Record<string, { generate: typeof generateGemini; env: string[] }> = {
  cloudflare: { generate: generateCloudflare, env: ['CLOUDFLARE_ACCOUNT_ID'] },
  gemini: { generate: generateGemini, env: ['GEMINI_API_KEY'] },
}

const toProductJpeg = (data: Buffer, file: string) =>
  sharp(data).resize(1200, 1500, { fit: 'cover' }).jpeg({ quality: 88, mozjpeg: true }).toFile(file)

const args = process.argv.slice(2)
const option = (name: string) => {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? undefined : args.splice(index, 2)[1]
}
const views = (option('views') ?? 'front,three-quarter,back').split(',').map((view) => view.trim())
const notes = option('notes') ?? ''
const recolor = option('recolor')
const subjectIndex = args.indexOf('--subject')
const subject = subjectIndex !== -1 && args.splice(subjectIndex, 1).length > 0
const [input, outDir] = args

const provider = PROVIDERS[PROVIDER]
if (!input || !outDir) {
  console.error('Usage: npm run generate:angles -- <photo> <output folder> [--views front,three-quarter,side,back] [--notes "..."]')
  process.exit(1)
}
if (!provider) {
  console.error(`Unknown IMAGE_PROVIDER "${PROVIDER}". Use: ${Object.keys(PROVIDERS).join(', ')}`)
  process.exit(1)
}
const missing = provider.env.filter((name) => !process.env[name])
if (PROVIDER === 'cloudflare' && !cloudflareToken()) missing.push('CLOUDFLARE_AI_TOKEN')
if (missing.length) {
  console.error(`Set ${missing.join(' and ')} in .env.local`)
  process.exit(1)
}
const unknown = views.filter((view) => !VIEWS[view])
if (unknown.length) {
  console.error(`Unknown view(s): ${unknown.join(', ')}. Use: ${Object.keys(VIEWS).join(', ')}`)
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })
const name = path.basename(input).replace(/\.[^.]+$/, '')
// Send images as JPEG so any input format works.
const asJpeg = async (data: Buffer | string): Promise<Image> => ({
  mimeType: 'image/jpeg',
  data: await sharp(data).jpeg({ quality: 92 }).toBuffer(),
})
const original = await asJpeg(input)
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

let failed = 0
if (recolor) {
  for (const entry of recolor.split(',')) {
    const [color, hex = ''] = entry.split(':').map((part) => part.trim())
    const file = path.join(outDir, `${name}-${slug(color)}.jpg`)
    try {
      const generated = await provider.generate(recolorPrompt(color, hex), [original])
      // The model only follows the color name loosely; shift the garment to the exact swatch.
      const framed = await sharp(generated).resize(1200, 1500, { fit: 'cover' }).toBuffer()
      const photo = await sharp(input).resize(1200, 1500, { fit: 'cover' }).toBuffer()
      await sharp(hex ? await matchColor(framed, hex, photo) : framed).jpeg({ quality: 88, mozjpeg: true }).toFile(file)
      console.log(`Saved ${file}`)
    } catch (error) {
      failed++
      console.error(`Failed ${color}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  process.exit(failed ? 1 : 0)
}

if (subject) {
  for (const view of views) {
    const file = path.join(outDir, `${name}-${view}.jpg`)
    try {
      await toProductJpeg(await provider.generate(subjectPrompt(view, notes), [original]), file)
      console.log(`Saved ${file}`)
    } catch (error) {
      failed++
      console.error(`Failed ${view}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  process.exit(failed ? 1 : 0)
}

const cutoutFile = path.join(outDir, `${name}-cutout.jpg`)
let cutout: Image
try {
  cutout = await asJpeg(await provider.generate(CUTOUT_PROMPT, [original]))
  await toProductJpeg(cutout.data, cutoutFile)
  console.log(`Saved ${cutoutFile}`)
} catch (error) {
  console.error(`Failed cutout: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}

for (const view of views) {
  const file = path.join(outDir, `${name}-${view}.jpg`)
  try {
    await toProductJpeg(await provider.generate(viewPrompt(view, notes), [original, cutout]), file)
    console.log(`Saved ${file}`)
  } catch (error) {
    failed++
    console.error(`Failed ${view}: ${error instanceof Error ? error.message : String(error)}`)
  }
}
process.exit(failed ? 1 : 0)
