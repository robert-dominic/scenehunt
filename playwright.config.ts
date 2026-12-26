import { defineConfig, devices } from '@playwright/test';

const PORT = 4319;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : 4,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    locale: 'en-GB',
    // Tests that need the service worker switch it back on.
    serviceWorkers: 'block',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', testIgnore: 'mobile.spec.ts', use: { viewport: { width: 1280, height: 850 } } },
    { name: 'mobile', testMatch: 'mobile.spec.ts', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: {
    // A separate folder, so a build with the fake key can never be deployed.
    command: `npx vite build --outDir .e2e-dist && npx vite preview --outDir .e2e-dist --port ${PORT} --strictPort`,
    port: PORT,
    env: { VITE_TMDB_API_KEY: 'test-key' },
    reuseExistingServer: false,
  },
});
