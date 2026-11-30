import { defineConfig, devices } from '@playwright/test';

// End-to-end tests against the production build (with the service worker), on a phone.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4310',
    ...devices['Pixel 7'],
    timezoneId: 'America/Bogota',
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && node scripts/serve.mjs 4310',
    url: 'http://localhost:4310',
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
});
