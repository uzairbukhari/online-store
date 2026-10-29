import dns from 'dns'
import https from 'https'
import net from 'net'
import type { MCPPluginConfig } from '@payloadcms/plugin-mcp'
import type { PayloadRequest } from 'payload'
import { z } from 'zod'

const MAX_BYTES = 10 * 1024 * 1024
const DOWNLOAD_TIMEOUT_MS = 20_000

type ToolResult = { content: { type: 'text'; text: string }[] }

const text = (value: string): ToolResult => ({ content: [{ type: 'text', text: value }] })

const ipv4Blocked = (address: string): boolean => {
  const [a, b, c] = address.split('.').map(Number)
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 || // multicast, reserved, broadcast
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  )
}

const publicIPv6 = new net.BlockList()
publicIPv6.addSubnet('2000::', 3, 'ipv6')

const blockedIPv6 = new net.BlockList()
blockedIPv6.addSubnet('2001::', 32, 'ipv6') // Teredo
blockedIPv6.addSubnet('2001:db8::', 32, 'ipv6') // documentation
blockedIPv6.addSubnet('2001:10::', 28, 'ipv6') // ORCHID
blockedIPv6.addSubnet('2002::', 16, 'ipv6') // 6to4 can wrap private IPv4

// True for anything that is not a public unicast address.
export const isPrivateAddress = (address: string): boolean => {
  if (net.isIPv4(address)) return ipv4Blocked(address)
  if (!net.isIPv6(address)) return true

  // Allowlist: only global unicast (2000::/3), minus ranges that tunnel or document.
  // IPv4-mapped, IPv4-compatible and NAT64 forms fall outside it and are refused.
  return !publicIPv6.check(address, 'ipv6') || blockedIPv6.check(address, 'ipv6')
}

export const assertPublicHttpsUrl = (raw: string): URL => {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error('Invalid URL')
  }
  if (url.protocol !== 'https:') throw new Error('Only https:// image URLs are allowed')
  if (url.username || url.password) throw new Error('URLs with credentials are not allowed')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (net.isIP(host) && isPrivateAddress(host)) throw new Error('URL must point to a public host')
  if (host === 'localhost' || host.endsWith('.localhost')) throw new Error('URL must point to a public host')
  return url
}

// DNS lookup that rejects private addresses at connect time, so the address that
// is checked is the address that is used (no DNS rebinding between check and fetch).
export const publicOnlyLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '', 0)
    const list = addresses as dns.LookupAddress[]
    if (!list.length || list.some(({ address }) => isPrivateAddress(address))) {
      return callback(new Error('URL must point to a public host'), '', 0)
    }
    if ((options as dns.LookupOptions).all) return callback(null, list as never, 0)
    callback(null, list[0].address, list[0].family)
  })
}

// Downloads at most MAX_BYTES; no redirects, hard timeout.
export const downloadImage = async (raw: string): Promise<Buffer> => {
  const url = assertPublicHttpsUrl(raw)
  return new Promise((resolve, reject) => {
    // Idle timeout per socket plus a hard limit on the whole download.
    const request = https.get(url, { lookup: publicOnlyLookup, timeout: DOWNLOAD_TIMEOUT_MS }, (response) => {
      if (response.statusCode !== 200) {
        response.resume()
        return reject(new Error(`Download failed with HTTP ${response.statusCode}`))
      }
      if (Number(response.headers['content-length'] ?? 0) > MAX_BYTES) {
        response.destroy()
        return reject(new Error('Image is larger than 10 MB'))
      }
      const chunks: Buffer[] = []
      let total = 0
      response.on('data', (chunk: Buffer) => {
        total += chunk.byteLength
        if (total > MAX_BYTES) {
          response.destroy()
          return reject(new Error('Image is larger than 10 MB'))
        }
        chunks.push(chunk)
      })
      response.on('end', () => resolve(Buffer.concat(chunks)))
      response.on('error', reject)
    })
    const timer = setTimeout(() => request.destroy(new Error('Download timed out')), DOWNLOAD_TIMEOUT_MS)
    request.on('close', () => clearTimeout(timer))
    request.on('timeout', () => request.destroy(new Error('Download timed out')))
    request.on('error', reject)
  })
}

// Raster images only, identified by their bytes (never SVG, which can carry scripts).
export const sniffImageType = (data: Buffer): string | null => {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png'
  }
  if (data.length >= 6 && /^GIF8[79]a$/.test(data.subarray(0, 6).toString('latin1'))) return 'image/gif'
  if (data.length >= 12 && data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP') {
    return 'image/webp'
  }
  return null
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
}

const safeName = (name: string, mimetype: string) => {
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) || 'image'
  return `${base}.${EXTENSIONS[mimetype]}`
}

const createMedia = async (req: PayloadRequest, { alt, data, name }: { alt: string; data: Buffer; name: string }) => {
  if (data.byteLength > MAX_BYTES) throw new Error('Image is larger than 10 MB')
  const mimetype = sniffImageType(data)
  if (!mimetype) throw new Error('Only JPEG, PNG, WebP or GIF images are allowed')

  const doc = await req.payload.create({
    collection: 'media',
    data: { alt },
    file: { data, mimetype, name: safeName(name, mimetype), size: data.byteLength },
    overrideAccess: false,
    req,
    user: req.user,
  })
  return text(
    `Image uploaded. Media ID: ${doc.id} (use this ID in a product's "images" field). URL: ${doc.url}`,
  )
}

type McpTool = NonNullable<NonNullable<MCPPluginConfig['mcp']>['tools']>[number]

export const mcpTools: McpTool[] = [
  {
    name: 'uploadImageFromUrl',
    description:
      'Download a JPEG, PNG, WebP or GIF image from a public https URL into the store media library. Returns the media ID to attach to a product via its "images" field.',
    parameters: {
      url: z.string().describe('Public https URL of the image'),
      alt: z.string().describe('Short description of the image, e.g. "Red silk maxi dress, front view"'),
      filename: z.string().optional().describe('Optional file name, e.g. red-maxi-front.jpg'),
    },
    handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
      try {
        const data = await downloadImage(String(args.url))
        const name = String(args.filename ?? new URL(String(args.url)).pathname.split('/').pop() ?? 'image')
        return await createMedia(req, { alt: String(args.alt), data, name })
      } catch (error) {
        return text(`Error uploading image: ${error instanceof Error ? error.message : String(error)}`)
      }
    },
  },
  {
    name: 'uploadImageBase64',
    description:
      'Upload a local JPEG, PNG, WebP or GIF image encoded as base64 into the store media library (max 10 MB). Returns the media ID to attach to a product via its "images" field.',
    parameters: {
      base64: z.string().describe('Base64-encoded image bytes, without a data: prefix'),
      filename: z.string().describe('File name, e.g. red-maxi-front.jpg'),
      alt: z.string().describe('Short description of the image'),
    },
    handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
      try {
        const encoded = String(args.base64).replace(/^data:[^,]+,/, '')
        if (encoded.length > Math.ceil((MAX_BYTES * 4) / 3) + 4) throw new Error('Image is larger than 10 MB')
        const data = Buffer.from(encoded, 'base64')
        return await createMedia(req, { alt: String(args.alt), data, name: String(args.filename) })
      } catch (error) {
        return text(`Error uploading image: ${error instanceof Error ? error.message : String(error)}`)
      }
    },
  },
]
