import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { buildSeedStatements } from './scripts/seed-lib.mjs';

export default defineConfig({
  test: {
    projects: [
      {
        // API dan database: dijalankan di runtime Workers dengan D1 lokal.
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: {
              bindings: {
                SESSION_SECRET: 'test-secret-do-not-use-in-production',
                TEST_MIGRATIONS: await readD1Migrations(path.join(__dirname, 'migrations')),
                TEST_SEED: await buildSeedStatements({ pin: '0611' }),
              },
            },
          })),
        ],
        test: {
          name: 'worker',
          // Full handoff chains over 20+ question interviews take several seconds.
          testTimeout: 30_000,
          include: ['worker/**/*.test.ts'],
          setupFiles: ['./worker/test/apply-migrations.ts'],
        },
      },
      {
        // Mesin validasi bersama (Node).
        test: { name: 'shared', include: ['shared/**/*.test.ts'], environment: 'node' },
      },
      {
        // Antarmuka React.
        plugins: [react()],
        test: {
          name: 'ui',
          include: ['src/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
        },
      },
    ],
  },
});
