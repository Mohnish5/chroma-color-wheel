import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: 'http://127.0.0.1:5191',
    channel: process.env.CHROMA_BROWSER,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    viewport: { width: 1080, height: 800 },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 5191 --strictPort',
    url: 'http://127.0.0.1:5191',
  },
})
