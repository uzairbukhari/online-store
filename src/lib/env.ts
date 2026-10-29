import { parseEnv } from '@neon/env'

import neonConfig from '../../neon'

// Typed, validated Neon env vars (Postgres + Object Storage) derived from neon.ts.
export const neonEnv = parseEnv(neonConfig)

export const MEDIA_BUCKET = 'assets'
