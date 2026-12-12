import { defineConfig } from 'vitest/config'

// Les tests ciblent la logique pure (src/core) : environnement Node, sans le plugin Cloudflare.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
