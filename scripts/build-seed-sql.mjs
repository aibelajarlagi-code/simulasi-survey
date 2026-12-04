// Menulis .wrangler/seed.sql dari seed/. PIN fasilitator dibaca dari FACILITATOR_PIN (default 0611 untuk lokal).
// Untuk produksi: FACILITATOR_PIN=<pin rahasia> node scripts/build-seed-sql.mjs, lalu
//   wrangler d1 execute DB --remote --file=.wrangler/seed.sql
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildSeedStatements, toSqlText } from './seed-lib.mjs';

const pin = process.env.FACILITATOR_PIN || '0611';
const statements = await buildSeedStatements({ pin });
mkdirSync('.wrangler', { recursive: true });
writeFileSync('.wrangler/seed.sql', toSqlText(statements));
console.log(
  `.wrangler/seed.sql: ${statements.length} pernyataan${process.env.FACILITATOR_PIN ? '' : ' (PIN lokal 0611)'}`,
);
