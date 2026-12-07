// Deploy ke Worker simulasi-survey (D1 sendiri) dari Cloudflare Workers Builds, tanpa terminal.
// 1) terapkan migrasi online, 2) isi data awal HANYA bila database masih kosong (seed.sql menghapus data lama),
// 3) deploy. Butuh variabel build FACILITATOR_PIN (6 angka) untuk pengisian pertama.
import { execSync } from 'node:child_process';

const cfg = '-c wrangler.simulasi.jsonc';
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env: process.env });

run(`npx wrangler d1 migrations apply DB --remote ${cfg}`);

const out = execSync(`npx wrangler d1 execute DB --remote ${cfg} --json --command "SELECT COUNT(*) AS n FROM events"`, {
  env: process.env,
}).toString();
const n = JSON.parse(out)[0].results[0].n;

if (n === 0) {
  if (!/^\d{6}$/.test(process.env.FACILITATOR_PIN ?? '')) {
    console.error('Database masih kosong: isi variabel build FACILITATOR_PIN dengan 6 angka.');
    process.exit(1);
  }
  run('node scripts/build-seed-sql.mjs');
  run(`npx wrangler d1 execute DB --remote ${cfg} --file=.wrangler/seed.sql`);
} else {
  console.log(`Data acara sudah ada (${n}), seed dilewati.`);
}

run(`npx wrangler deploy ${cfg}`);
