// Adds the demo catalog to an existing store:
//   STORE=libaas CATALOG=dresses npm run seed:products
import { getPayload } from 'payload'

import config from '../src/payload.config'
import { seedProductsIntoStore } from '../src/seed/products'

const store = process.env.STORE
if (!store) {
  console.error('Set STORE to the store short name, e.g. STORE=libaas')
  process.exit(1)
}

const payload = await getPayload({ config })
await seedProductsIntoStore(payload, store, process.env.CATALOG || 'dresses')
process.exit(0)
