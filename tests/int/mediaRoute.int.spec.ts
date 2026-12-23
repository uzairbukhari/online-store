import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GET } from '@/app/(payload)/api/media/file/[filename]/route'

const ETAG = '"abc123"'

describe('media file route', () => {
  const cancel = vi.fn()
  const send = vi.spyOn(S3Client.prototype, 'send')

  beforeEach(() => {
    vi.stubEnv('LOCAL_MEDIA', 'false')
    cancel.mockClear()
    send.mockReset()
    send.mockImplementation(async () => ({
      ContentType: 'image/jpeg',
      ETag: ETAG,
      Body: { transformToWebStream: () => new ReadableStream({ start: (c) => c.enqueue(new Uint8Array([1])), cancel }) },
    }))
  })
  afterEach(() => vi.unstubAllEnvs())

  const load = (ifNoneMatch?: string) =>
    GET(new Request('http://localhost/api/media/file/a.jpg', { headers: ifNoneMatch ? { 'if-none-match': ifNoneMatch } : {} }), {
      params: Promise.resolve({ filename: 'a.jpg' }),
    })

  it('sends the picture on a first visit', async () => {
    const response = await load()
    expect(response.status).toBe(200)
    expect(response.headers.get('etag')).toBe(ETAG)
  })

  it.each([ETAG, `W/${ETAG}`, `"old", ${ETAG}`])('answers 304 when the browser already has it (%s)', async (header) => {
    const response = await load(header)
    expect(response.status).toBe(304)
    expect(cancel).toHaveBeenCalledOnce()
  })

  it('sends the new picture when the browser has an old one', async () => {
    expect((await load('"old"')).status).toBe(200)
  })

  // Storage rejects the signature when Cloudflare drops this header, which showed as broken images.
  it('never passes If-None-Match on to storage', async () => {
    await load(ETAG)
    const command = send.mock.calls[0][0] as GetObjectCommand
    expect(command.input).not.toHaveProperty('IfNoneMatch')
  })
})
