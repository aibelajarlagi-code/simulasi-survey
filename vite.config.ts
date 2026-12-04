import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Penanda versi (6 Nov): setiap build punya versi sendiri. Aplikasi yang terbuka membandingkannya dengan
// /version.json di server dan menampilkan "Ada versi baru, muat ulang" bila sudah tertinggal.
const APP_VERSION = new Date().toISOString();

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(),
    {
      name: 'survey-enumerator-version',
      apply: 'build',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: APP_VERSION }) });
      },
    },
  ],
});
