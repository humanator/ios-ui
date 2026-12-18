import { defineConfig, devices } from '@playwright/test'

// 402 x 874 is the iPhone Apple's library draws.
const iphone = { ...devices['iPhone 15'], viewport: { width: 402, height: 874 } }
const desktop = devices['Desktop Safari']

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:4173/ios-ui/', trace: 'retain-on-failure' },
  projects: [
    { name: 'iphone-light', use: { ...iphone, colorScheme: 'light' } },
    { name: 'iphone-dark', use: { ...iphone, colorScheme: 'dark' } },
    { name: 'desktop-light', use: { ...desktop, colorScheme: 'light' } },
    { name: 'desktop-dark', use: { ...desktop, colorScheme: 'dark' } },
  ],
  webServer: {
    command: 'npm run demo:build && node scripts/serve.mjs demo/out 4173 /ios-ui',
    url: 'http://127.0.0.1:4173/ios-ui/',
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
