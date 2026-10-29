import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// Store pages are rendered per request (host-based tenant), so no incremental cache is configured.
export default defineCloudflareConfig({})
