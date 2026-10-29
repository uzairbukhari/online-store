import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

import { testEnv } from './tests/int/testEnv'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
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
