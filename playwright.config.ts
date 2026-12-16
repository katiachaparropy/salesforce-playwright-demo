import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

// Local runs read SF_* from .env; in CI they come from GitHub Actions secrets.
dotenv.config({ quiet: true });

/**
 * UI tests drive Salesforce Lightning (Chromium only).
 * API tests call the Salesforce REST API directly.
 * Both authenticate with OAuth 2.0 Client Credentials (no login screen, no MFA).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI
    ? [['html', { open: 'never' }], ['list'], ['github']]
    : [['html', { open: 'never' }], ['list']],

  use: {
    trace: 'on-first-retry',
    // Evidence for every UI test (passing ones too); API tests have no page, their evidence is the report's steps.
    screenshot: 'on',
    video: 'retain-on-failure',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },

  projects: [
    {
      // Logs in once and saves the browser session for every UI test.
      name: 'setup',
      testDir: './tests/ui',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: process.env.SF_INSTANCE_URL },
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], baseURL: process.env.SF_INSTANCE_URL, storageState: 'playwright/.auth/user.json' },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: process.env.SF_INSTANCE_URL, extraHTTPHeaders: { Accept: 'application/json' } },
    },
  ],
});
