// `npm run test:live` tests the deployed app; `npm test` tests a local `wrangler dev`.
import { defineConfig, devices } from '@playwright/test';

const LIVE_URL = process.env.LIVE_URL || 'https://jarvis-the-helper.example.workers.dev';
const baseURL = process.env.BASE_URL || LIVE_URL;
const local = new URL(baseURL).hostname === 'localhost';

// Locally, give each run its own pretend IP address so the per-IP limits do not carry over between runs.
const octet = () => Math.floor(Math.random() * 250) + 1;

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    ...(local && { extraHTTPHeaders: { 'CF-Connecting-IP': `10.${octet()}.${octet()}.${octet()}` } }),
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    // WebKit refuses Secure cookies on http://localhost, so the iPhone profile needs the live https site.
    ...(local ? [] : [{ name: 'iphone', use: { ...devices['iPhone 13'] } }]),
  ],
  webServer: local ? { command: 'npm run dev', url: baseURL, reuseExistingServer: true, timeout: 120_000 } : undefined,
});
