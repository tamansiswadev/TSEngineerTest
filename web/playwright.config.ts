import { defineConfig } from '@playwright/test';

// Expects the API (localhost:4000, seeded) and the web (localhost:3000) to be running: `npm run dev` from the repo root.
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
