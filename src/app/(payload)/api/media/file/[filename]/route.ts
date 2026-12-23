import { GetObjectCommand, S3Client, S3ServiceException } from '@aws-sdk/client-s3'
import config from '@payload-config'
import { REST_GET } from '@payloadcms/next/routes'

import { MEDIA_BUCKET, neonEnv } from '@/lib/env'

// Streams media straight from object storage instead of going through Payload.
// Booting Payload on a cold Worker isolate costs more CPU than the Workers Free plan
// allows, so a page loading many images at once got 500/503s on the cold ones.
// Media is public (read: () => true), so skipping Payload's access check changes nothing.

const s3 = new S3Client({
  credentials: {
    accessKeyId: neonEnv.storage.accessKeyId,
    secretAccessKey: neonEnv.storage.secretAccessKey,
  },
  endpoint: neonEnv.storage.endpoint,
  region: neonEnv.storage.region,
  forcePathStyle: true,
})

const CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800'
// Mirrors the upload mimeTypes allowed by the Media collection.
const SAFE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

const matchesETag = (header: string | null, etag: string) => {
  const bare = (tag: string) => tag.trim().replace(/^W\//, '')
  return header?.split(',').some((tag) => tag.trim() === '*' || bare(tag) === bare(etag)) ?? false
}

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params

  // Media files sit at the top level of the bucket; never let a request reach other keys.
  if (/[/\\]/.test(filename) || filename.startsWith('.')) {
    return new Response('Not Found', { status: 404 })
  }

  // LOCAL_MEDIA=true keeps uploads on disk, which only Payload knows how to serve.
  if (process.env.LOCAL_MEDIA === 'true') {
    return REST_GET(config)(request, { params: Promise.resolve({ slug: ['media', 'file', filename] }) })
  }

  try {
    // The browser's If-None-Match is answered here and never passed on. The SDK signs that header, and
    // Cloudflare can drop it on the way to storage, which then refuses the request (403, a broken image).
    const object = await s3.send(new GetObjectCommand({ Bucket: MEDIA_BUCKET, Key: filename }))
    if (object.ETag && matchesETag(request.headers.get('if-none-match'), object.ETag)) {
      await object.Body?.transformToWebStream().cancel()
      return new Response(null, { status: 304, headers: { 'Cache-Control': CACHE_CONTROL, ETag: object.ETag } })
    }
    // Only raster images render inline; anything else (SVG, HTML) could run script on the store's origin.
    const contentType = object.ContentType && SAFE_TYPES.has(object.ContentType) ? object.ContentType : null
    const headers = new Headers({
      'Cache-Control': CACHE_CONTROL,
      'Content-Type': contentType ?? 'application/octet-stream',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    })
    if (!contentType) headers.set('Content-Disposition', 'attachment')
    if (object.ContentLength !== undefined) headers.set('Content-Length', String(object.ContentLength))
    if (object.ETag) headers.set('ETag', object.ETag)
    return new Response(object.Body?.transformToWebStream(), { headers })
  } catch (error) {
    const status = error instanceof S3ServiceException ? error.$metadata.httpStatusCode : undefined
    if (status === 404 || (error instanceof S3ServiceException && error.name === 'NoSuchKey')) {
      // Artwork shipped with the app (public/store-assets) is listed in the media library
      // like any upload, but its bytes live in the deploy rather than in object storage.
      if (/^[\w][\w.-]*$/.test(filename)) {
        return new Response(null, {
          status: 302,
          headers: { Location: `/store-assets/${filename}`, 'Cache-Control': 'public, max-age=300' },
        })
      }
      return new Response('Not Found', { status: 404 })
    }
    throw error
  }
}
