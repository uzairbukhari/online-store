import { NextResponse, type NextRequest } from 'next/server'

import { processZiinaWebhook } from '@/lib/ziinaWebhook'
import { getPayloadClient } from '@/lib/store'

// Ziina posts payment updates here, one URL per store (see processZiinaWebhook for the checks).
export async function POST(request: NextRequest, { params }: { params: Promise<{ storeId: string }> }) {
  const status = await processZiinaWebhook({
    payload: await getPayloadClient(),
    tenantId: Number((await params).storeId),
    body: await request.text(),
    signature: request.headers.get('x-hmac-signature'),
  })
  return new NextResponse(status === 200 ? JSON.stringify({ ok: true }) : null, { status })
}
