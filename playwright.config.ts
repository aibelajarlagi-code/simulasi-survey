// Tes E2E (SPEC 10 poin 3): satu tim, lima peran, dari masuk sampai komitmen, di Chrome yang terpasang.
// Menjalankan server lokal (`npm run dev`) bila belum berjalan. Tes mereset data event lokal lewat Mode latihan.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    locale: 'id-ID',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'hp', use: { ...devices['Pixel 7'], channel: 'chrome' } }],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173/api/health',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
