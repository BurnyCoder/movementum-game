// Browser tests on the built site. Guide: https://playwright.dev/docs/test-webserver
import { defineConfig, devices } from '@playwright/test';

/** Set SITE to test a site that already runs, for example the published one. */
const site = process.env.SITE ?? 'http://localhost:5190';

export default defineConfig({
  testDir: 'tests/browser', timeout: 120_000, workers: 3, reporter: [['list']], outputDir: 'logs/playwright',
  use: { baseURL: site },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    // Test machines without a graphics card: let Firefox draw in software.
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } } },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  ...(process.env.SITE ? {} : { webServer: { command: 'npx vite preview --port 5190 --strictPort', url: 'http://localhost:5190', reuseExistingServer: !process.env.CI } }),
});
