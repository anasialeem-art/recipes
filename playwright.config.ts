import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/build.ts',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    // Close to a Galaxy S25: a touch screen of 360 by 780.
    ...devices['Pixel 7'],
    viewport: { width: 360, height: 780 },
    // The full browser. The smaller headless shell always denies notifications.
    channel: 'chromium',
    actionTimeout: 5000,
    locale: 'en-GB',
    timezoneId: 'Europe/Berlin',
  },
})
