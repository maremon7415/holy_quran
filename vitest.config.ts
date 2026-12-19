import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    // tests/e2e is Playwright's; never let vitest pick it up
    exclude: ['tests/e2e/**', 'node_modules/**'],
    // per-IP API rate limits (lib/api/ratelimit.ts) would trip suites that call the handlers in a loop;
    // tests/unit/api/rate-limit.test.ts turns them back on
    env: { API_RATE_LIMIT: 'off' },
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname),
      '@': path.resolve(__dirname),
      // `server-only` throws outside the Next.js server bundle; stub it for unit tests
      'server-only': path.resolve(__dirname, 'tests/helpers/server-only.ts'),
    },
  },
})
