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
        GITHUB_OAUTH_URL: `http://localhost:${MOCK_PORT}/login/oauth`,
        GITHUB_REST_URL: `http://localhost:${MOCK_PORT}/rest`,
        GITHUB_APP_CLIENT_ID: 'cliente-de-mentira',
        GITHUB_APP_CLIENT_SECRET: 'secreto-de-mentira',
        GITHUB_APP_SLUG: 'gitasere-test',
        SESSION_SECRET: 'una-clave-de-mentira-bien-larguita-para-e2e',
        SITE_URL: `http://localhost:${APP_PORT}`,
      },
    },
  ],
});
