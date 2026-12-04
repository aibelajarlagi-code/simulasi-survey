// Uji waktu CPU (Tahap 7), terpisah dari `npm test`: `npm run check:cpu`.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['scripts/cpu/*.test.ts'], environment: 'node', testTimeout: 120_000 },
});
