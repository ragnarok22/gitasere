import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'server-only': fileURLToPath(new URL('./tests/server-only-stub.ts', import.meta.url)),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      include: [
        'src/stats/**',
        'src/server/**',
        'src/shared/**',
        'src/app/api/**',
        'src/video/scene-plan.ts',
      ],
      // Real rendering needs Chrome: the e2e tests cover it.
      exclude: ['src/server/render-video.ts'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 75 },
    },
  },
});
