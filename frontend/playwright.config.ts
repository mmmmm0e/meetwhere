import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const python =
  process.platform === 'win32'
    ? path.join(root, '.venv', 'Scripts', 'python.exe')
    : path.join(root, '.venv', 'bin', 'python')

const baseURL = process.env.PLAYWRIGHT_BASE_URL

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  use: {
    baseURL: baseURL ?? 'http://127.0.0.1:5173',
    channel: process.env.CI ? 'chromium' : 'chrome',
    headless: true,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: baseURL
    ? undefined
    : [
        {
          command: `"${python}" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`,
          cwd: root,
          url: 'http://127.0.0.1:8000/api/health',
          reuseExistingServer: !process.env.CI,
        },
        {
          command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
          url: 'http://127.0.0.1:5173',
          reuseExistingServer: !process.env.CI,
        },
      ],
})
