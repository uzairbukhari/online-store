// True inside the Cloudflare Workers runtime (deployed Worker or `wrangler dev`).
export const isCloudflareWorker =
  typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers'
