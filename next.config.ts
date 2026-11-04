import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const isCloudflareBuild = process.env.CLOUDFLARE_BUILD === 'true'

const nextConfig: NextConfig = {
  images: {
    // Workers cannot run the Next.js image optimizer without the paid Cloudflare Images binding.
    unoptimized: isCloudflareBuild,
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      // Brand artwork shipped with the app (see public/store-assets).
      {
        pathname: '/store-assets/**',
      },
    ],
  },
  // admin.libaasbyemaan.com is the admin panel only: its root opens the admin, not a storefront.
  async redirects() {
    return [
      {
        source: '/',
        has: [{ type: 'host', value: 'admin.libaasbyemaan.com' }],
        destination: '/admin',
        permanent: false,
      },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
