import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  timeout: 30000,
  expect: { timeout: 5000 },
  workers: 2,
  use: {
    baseURL: process.env.TEST_URL || 'http://127.0.0.1:5180',
    channel: process.env.CHROME_CHANNEL || undefined,
    viewport: { width: 1080, height: 760 },
    trace: 'retain-on-failure',
  },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: 'npx --no-install vite --host 127.0.0.1 --port 5180 --strictPort',
        url: 'http://127.0.0.1:5180',
        env: {
          VITE_FIREBASE_PROJECT_ID: '',
          VITE_FIREBASE_AUTH_DOMAIN: '',
          VITE_FIREBASE_API_KEY: '',
          VITE_FIREBASE_APP_ID: '',
        },
      },
})
