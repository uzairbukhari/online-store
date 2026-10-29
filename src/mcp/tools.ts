import dns from 'dns/promises'
import net from 'net'
import type { MCPPluginConfig } from '@payloadcms/plugin-mcp'
import type { PayloadRequest } from 'payload'
import { z } from 'zod'

const MAX_BYTES = 10 * 1024 * 1024

type ToolResult = { content: { type: 'text'; text: string }[] }

const text = (value: string): ToolResult => ({ content: [{ type: 'text', text: value }] })

const isPrivateAddress = (address: string): boolean => {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number)
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    )
  }
  const lower = address.toLowerCase()
  return lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('::ffff:')
}

// Only public https URLs, so the API key cannot be used to probe internal services.
export const assertPublicHttpsUrl = async (raw: string): Promise<URL> => {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error('Invalid URL')
  }
  if (url.protocol !== 'https:') throw new Error('Only https:// image URLs are allowed')
  const addresses = await dns.lookup(url.hostname, { all: true })
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error('URL must point to a public host')
  }
  return url
}

const createMedia = async (
  req: PayloadRequest,
  { alt, data, mimetype, name }: { alt: string; data: Buffer; mimetype: string; name: string },
) => {
  if (!mimetype.startsWith('image/')) throw new Error(`Not an image (${mimetype})`)
  if (data.byteLength > MAX_BYTES) throw new Error('Image is larger than 10 MB')

  const doc = await req.payload.create({
    collection: 'media',
    data: { alt },
    file: { data, mimetype, name, size: data.byteLength },
    overrideAccess: false,
    req,
    user: req.user,
  })
  return text(
    `Image uploaded. Media ID: ${doc.id} (use this ID in a product's "images" field). URL: ${doc.url}`,
  )
}

const safeName = (name: string, mimetype: string) => {
  const base = name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80) || 'image'
  return /\.[a-z0-9]+$/i.test(base) ? base : `${base}.${mimetype.split('/')[1] ?? 'jpg'}`
}

type McpTool = NonNullable<NonNullable<MCPPluginConfig['mcp']>['tools']>[number]

export const mcpTools: McpTool[] = [
  {
    name: 'uploadImageFromUrl',
    description:
      'Download an image from a public https URL into the store media library. Returns the media ID to attach to a product via its "images" field.',
    parameters: {
      url: z.string().describe('Public https URL of the image'),
      alt: z.string().describe('Short description of the image, e.g. "Red silk maxi dress, front view"'),
      filename: z.string().optional().describe('Optional file name, e.g. red-maxi-front.jpg'),
    },
    handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
      try {
        const url = await assertPublicHttpsUrl(String(args.url))
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000) })
        if (!response.ok) throw new Error(`Download failed with HTTP ${response.status}`)
        const declared = Number(response.headers.get('content-length') ?? 0)
        if (declared > MAX_BYTES) throw new Error('Image is larger than 10 MB')
        const mimetype = (response.headers.get('content-type') ?? '').split(';')[0].trim()
        const data = Buffer.from(await response.arrayBuffer())
        const name = safeName(String(args.filename ?? url.pathname.split('/').pop() ?? 'image'), mimetype)
        return await createMedia(req, { alt: String(args.alt), data, mimetype, name })
      } catch (error) {
        return text(`Error uploading image: ${error instanceof Error ? error.message : String(error)}`)
      }
    },
  },
  {
    name: 'uploadImageBase64',
    description:
      'Upload a local image file encoded as base64 into the store media library (max 10 MB). Returns the media ID to attach to a product via its "images" field.',
    parameters: {
      base64: z.string().describe('Base64-encoded image bytes, without a data: prefix'),
      mimetype: z.string().describe('Image MIME type, e.g. image/jpeg, image/png, image/webp'),
      filename: z.string().describe('File name, e.g. red-maxi-front.jpg'),
      alt: z.string().describe('Short description of the image'),
    },
    handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
      try {
        const mimetype = String(args.mimetype)
        const data = Buffer.from(String(args.base64).replace(/^data:[^,]+,/, ''), 'base64')
        const name = safeName(String(args.filename), mimetype)
        return await createMedia(req, { alt: String(args.alt), data, mimetype, name })
      } catch (error) {
        return text(`Error uploading image: ${error instanceof Error ? error.message : String(error)}`)
      }
    },
  },
]
