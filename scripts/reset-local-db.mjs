// Menghapus database D1 lokal agar migrasi dan seed bisa diulang dari nol. Tidak menyentuh database di Cloudflare.
import { rmSync } from 'node:fs';

try {
  rmSync('.wrangler/state/v3/d1', { recursive: true, force: true });
  console.log('Database D1 lokal dihapus.');
} catch (err) {
  if (err.code !== 'EPERM' && err.code !== 'EBUSY') throw err;
  // Windows locks the file while `npm run dev` is running. Seeding clears every table anyway.
  console.log('Database lokal sedang dipakai dev server; dilewati. Migrasi dan seed tetap dijalankan.');
}
