import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

import { testEnv } from './tests/int/testEnv'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  // Next.js resolves this marker package itself; outside Next it is only an empty module.
  resolve: { alias: { 'server-only': fileURLToPath(new URL('./node_modules/next/dist/compiled/server-only/empty.js', import.meta.url)) } },
  test: {
    environment: 'node',
    env: testEnv,
    globalSetup: ['./tests/int/globalSetup.ts'],
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/int/**/*.int.spec.ts'],
    // One in-memory database shared by all files; keep runs sequential.
    fileParallelism: false,
    hookTimeout: 60_000,
  },
})
