import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// Store pages are rendered per request (host-based tenant), so no incremental cache is configured.
export default {
  ...defineCloudflareConfig({}),
  // Turbopack emits hashed external module names that the Worker bundler cannot resolve.
  buildCommand: 'npx cross-env NODE_OPTIONS=--max-old-space-size=8000 next build --webpack',
}
