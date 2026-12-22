import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant'
import { s3Storage } from '@payloadcms/storage-s3'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { isSuperAdminUser } from './access/roles'
import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Pages } from './collections/Pages'
import { Products } from './collections/Products'
import { Reviews } from './collections/Reviews'
import { Tenants } from './collections/Tenants'
import { Users } from './collections/Users'
import { MEDIA_BUCKET, neonEnv } from './lib/env'
import { isCloudflareWorker } from './lib/runtime'
import { mcpTools } from './mcp/tools'
import type { Config } from './payload-types'

// On Cloudflare the database is reached through Hyperdrive, which pools connections
// itself, so each pg connection is used once. Elsewhere use Neon's URLs directly.
const databaseConnection = async () => {
  if (isCloudflareWorker) {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')
    const { env } = await getCloudflareContext({ async: true })
    return { connectionString: (env as unknown as { HYPERDRIVE: { connectionString: string } }).HYPERDRIVE.connectionString, maxUses: 1 }
  }
  // Pooled URL for app traffic; direct URL for migrations (PgBouncer breaks session state).
  const url = process.env.PAYLOAD_MIGRATING === 'true' ? neonEnv.postgres.databaseUrlUnpooled : neonEnv.postgres.databaseUrl
  return { connectionString: withExplicitSslMode(url) }
}

// pg already treats prefer/require/verify-ca as verify-full but warns that this changes in pg v9.
// Spell out verify-full to keep today's behavior and silence the warning.
const withExplicitSslMode = (url: string) => url.replace(/([?&]sslmode=)(prefer|require|verify-ca)\b/, '$1verify-full')

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' · Store admin',
    },
    // The built-in icon, so no request goes to an outside avatar service.
    avatar: 'default',
    components: {
      graphics: {
        Icon: '/components/admin/Brand#AdminIcon',
        Logo: '/components/admin/Brand#AdminLogo',
      },
      beforeLogin: ['/components/admin/LoginIntro#LoginIntro'],
      // Google sign-in: the only way into the admin on the live site (see src/lib/googleAuth.ts).
      afterLogin: ['/components/admin/GoogleSignIn#GoogleSignIn'],
      Nav: '/components/admin/shell/Nav#Nav',
      actions: ['/components/admin/shell/HeaderActions#HeaderActions'],
      views: {
        // "Today": orders to confirm, low stock and quick actions instead of a list of collections.
        dashboard: { Component: '/components/admin/dashboard/TodayDashboard#TodayDashboard' },
        customers: { Component: '/components/admin/customers/CustomersView#CustomersView', path: '/customers', exact: true, meta: { title: 'Customers' } },
        packingSlips: { Component: '/components/admin/orders/PackingSlips#PackingSlips', path: '/packing-slips', exact: true, meta: { title: 'Packing slips' } },
        newStore: { Component: '/components/admin/platform/NewStoreView#NewStoreView', path: '/new-store', exact: true, meta: { title: 'New store' } },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  // Order sets the sidebar: Sell first, then Storefront, then Team.
  collections: [Orders, Products, Reviews, Categories, Pages, Media, Tenants, Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: await databaseConnection(),
    // Per-operation connections on Workers (see src/lib/workerPg.ts).
    ...(isCloudflareWorker ? { pg: (await import('./lib/workerPg')).workerPg } : {}),
    // Schema changes go through `npm run migrate`, never auto-push.
    push: false,
  }),
  // Without Resend credentials, emails are logged to the console.
  ...(process.env.RESEND_API_KEY && process.env.EMAIL_FROM
    ? {
        email: resendAdapter({
          apiKey: process.env.RESEND_API_KEY,
          defaultFromAddress: process.env.EMAIL_FROM,
          defaultFromName: process.env.EMAIL_FROM_NAME || 'Online Store',
        }),
      }
    : {}),
  // sharp is a native module and cannot run on Cloudflare Workers; images are then served unresized.
  sharp: isCloudflareWorker ? undefined : (await import('sharp')).default,
  plugins: [
    multiTenantPlugin<Config>({
      collections: {
        products: {},
        categories: {},
        orders: {},
        pages: {},
        reviews: {},
        media: {},
      },
      userHasAccessToAllTenants: (user) => isSuperAdminUser(user),
      // Only super admins decide which stores a user manages (no self-assignment).
      tenantsArrayField: {
        includeDefaultField: true,
        arrayFieldAccess: {
          read: () => true,
          create: ({ req }) => isSuperAdminUser(req.user),
          update: ({ req }) => isSuperAdminUser(req.user),
        },
        tenantFieldAccess: {
          read: () => true,
          create: ({ req }) => isSuperAdminUser(req.user),
          update: ({ req }) => isSuperAdminUser(req.user),
        },
      },
    }),
    mcpPlugin({
      userCollection: 'users',
      collections: {
        products: {
          description:
            'Store products. Create with status "draft" unless told to publish. Upload images first with uploadImageFromUrl or uploadImageBase64 and pass the returned media IDs in "images".',
          enabled: { find: true, create: true, update: true, delete: true },
        },
        categories: {
          description: 'Product categories of the store. Find existing ones before creating new ones.',
          enabled: { find: true, create: true, update: true },
        },
        media: {
          description: 'Uploaded product images. Use the upload tools to add new images.',
          enabled: { find: true, update: true, delete: true },
        },
        orders: {
          description: 'Cash on delivery orders. Update "status" as orders are confirmed, shipped or delivered.',
          enabled: { find: true, update: true },
        },
        tenants: {
          description: 'Store settings such as currency, fees and theme.',
          enabled: { find: true },
        },
      },
      mcp: { tools: mcpTools },
    }),
    s3Storage({
      // LOCAL_MEDIA=true keeps uploads on disk for local dev (no Neon storage traffic).
      enabled: process.env.LOCAL_MEDIA !== 'true',
      collections: { media: true },
      bucket: MEDIA_BUCKET,
      config: {
        credentials: {
          accessKeyId: neonEnv.storage.accessKeyId,
          secretAccessKey: neonEnv.storage.secretAccessKey,
        },
        endpoint: neonEnv.storage.endpoint,
        region: neonEnv.storage.region,
        // Neon Object Storage requires path-style addressing.
        forcePathStyle: true,
      },
    }),
  ],
})
