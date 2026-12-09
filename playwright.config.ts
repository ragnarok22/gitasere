import { defineConfig, devices } from '@playwright/test';

const APP_PORT = 3100;
const MOCK_PORT = 4010;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 5 * 60_000,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${APP_PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Requires `pnpm build` first.
  webServer: [
    {
      command: 'pnpm exec tsx tests/e2e/mock-github.ts',
      url: `http://localhost:${MOCK_PORT}`,
      reuseExistingServer: false,
    },
    {
      command: `pnpm exec next start -p ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}`,
      reuseExistingServer: false,
      env: {
        GITHUB_TOKEN: 'token-de-mentira',
        GITHUB_API_URL: `http://localhost:${MOCK_PORT}/graphql`,
      },
    },
  ],
});
