import { defineConfig } from '@playwright/test';

/**
 * Test end-to-end sulla versione finale (build + vite preview):
 * iPhone 390×844 e PC 1280×800, ora di Roma.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    timezoneId: 'Europe/Rome',
    locale: 'it-IT',
    serviceWorkers: 'allow',
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'iphone',
      use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
    },
    { name: 'pc', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
  ],
});
