import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4399',
    channel: 'chrome',
    headless: true,
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm.cmd run preview -- --host 127.0.0.1 --port 4399 --strictPort',
    url: 'http://127.0.0.1:4399',
    reuseExistingServer: false,
    timeout: 45000,
    env: {
      NODE_ENV: 'test',
    },
  },
});
