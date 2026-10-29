import { getPayload } from 'payload'

import config from '../src/payload.config'
import { seed } from '../src/seed'

const payload = await getPayload({ config })
await seed(payload)
process.exit(0)
