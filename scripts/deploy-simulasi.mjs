// Deploy ke Worker simulasi-survey (D1 sendiri) dari Cloudflare Workers Builds, tanpa terminal.
// 1) terapkan migrasi online, 2) isi data awal HANYA bila database masih kosong (seed.sql menghapus data lama),
// 3) deploy. Butuh variabel build FACILITATOR_PIN (6 angka) untuk pengisian pertama.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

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

// Plugin Vite menulis konfigurasi hasil build untuk survey-enumerator; salin dengan nama Worker dan database simulasi-survey.
const built = JSON.parse(readFileSync('dist/survey_enumerator/wrangler.json', 'utf8'));
const own = JSON.parse(
  readFileSync('wrangler.simulasi.jsonc', 'utf8')
    .split('\n')
    .filter((l) => !l.trim().startsWith('//'))
    .join('\n')
    .replace(/,(\s*[}\]])/g, '$1'),
);
built.name = own.name;
built.d1_databases = built.d1_databases.map((d) => ({
  ...d,
  database_name: own.d1_databases[0].database_name,
  database_id: own.d1_databases[0].database_id,
}));
writeFileSync('dist/survey_enumerator/wrangler.simulasi.json', JSON.stringify(built));
run('npx wrangler deploy -c dist/survey_enumerator/wrangler.simulasi.json');
