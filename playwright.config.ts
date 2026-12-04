import { defineConfig, devices } from '@playwright/test';

// Servers used by the end-to-end tests (all local; nothing is deployed, nothing real is sent):
//   :3100  the ORIGINAL-content build (.next-original: every captured section, for functional/design tests),
//          no delivery endpoints configured (honest "not connected yet" paths)
//   :4999  a local mock webhook that records what the site would deliver
//   :3101  the same build with CONTACT/NEWSLETTER_WEBHOOK_URL pointing at the mock (success paths)
//   :3102  the RELEASE build (.next, unapproved content withheld) for tests/e2e/release.spec.ts
// Build first: npm run build && npm run build:original. Ports can be moved with E2E_PORT / E2E_WEBHOOK_PORT / E2E_MOCK_PORT when the
// defaults are busy (servers already listening on these ports are reused, so a stale build would be tested).
const PORT = Number(process.env.E2E_PORT || 3100);
const WEBHOOK_PORT = Number(process.env.E2E_WEBHOOK_PORT || 3101);
const MOCK_PORT = Number(process.env.E2E_MOCK_PORT || 4999);
const RELEASE_PORT = Number(process.env.E2E_RELEASE_PORT || 3102);
process.env.E2E_RELEASE_BASE = `http://127.0.0.1:${RELEASE_PORT}`;
const ORIGINAL = { NEXT_DIST_DIR: '.next-original', NEXT_PUBLIC_CONTENT_MODE: 'original' };
process.env.E2E_WEBHOOK_BASE = `http://127.0.0.1:${WEBHOOK_PORT}`;
process.env.E2E_MOCK_BASE = `http://127.0.0.1:${MOCK_PORT}`;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'test-results/e2e-results.json' }]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  webServer: [
    // FORM_RATE_LIMIT: every test browser shares one client address; the limit itself is covered by unit tests
    { command: `npx next start -p ${PORT}`, url: `http://127.0.0.1:${PORT}/robots.txt`, reuseExistingServer: true, timeout: 60_000, env: { ...ORIGINAL, FORM_RATE_LIMIT: '200' } },
    { command: `npx next start -p ${RELEASE_PORT}`, url: `http://127.0.0.1:${RELEASE_PORT}/robots.txt`, reuseExistingServer: true, timeout: 60_000 },
    { command: `node tests/e2e/mock-webhook.mjs ${MOCK_PORT}`, url: `http://127.0.0.1:${MOCK_PORT}/health`, reuseExistingServer: true },
    {
      command: `npx next start -p ${WEBHOOK_PORT}`, url: `http://127.0.0.1:${WEBHOOK_PORT}/robots.txt`, reuseExistingServer: true, timeout: 60_000,
      env: { ...ORIGINAL, FORM_RATE_LIMIT: '200', CONTACT_WEBHOOK_URL: `http://127.0.0.1:${MOCK_PORT}/contact`, NEWSLETTER_WEBHOOK_URL: `http://127.0.0.1:${MOCK_PORT}/newsletter`, CONTACT_WEBHOOK_SECRET: 'e2e-secret' },
    },
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: /journeys|smoke/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: /journeys|smoke/ },
  ],
});
