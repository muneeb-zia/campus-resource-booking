import { defineConfig, devices } from '@playwright/test';

// PostgreSQL must be running first: npm --prefix booking-api run db:local
export default defineConfig({
  testDir: './e2e',
  workers: 1, // the tests share one student account
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3001', trace: 'retain-on-failure' },
  webServer: [
    { command: 'npm --prefix booking-api start', url: 'http://localhost:4000/health', reuseExistingServer: true },
    { command: 'npm run build && npm start', url: 'http://localhost:3001/api/health', reuseExistingServer: true, timeout: 240_000 },
  ],
});
