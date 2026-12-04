#!/usr/bin/env node
// Membangun daftar pertanyaan (seed/instruments) dan kunci jawaban persona (seed/personas) dari kuesioner BI 2026
// (zip "TOR & Kuesioner", keputusan 4 Des 2026): seluruh pertanyaan seluruh survei kecuali SHPR Sekunder; SKDU per
// sektor dan PPKom per jenis properti sebagai survei sendiri; latar Riau. Teks pertanyaan mengikuti kuesioner BI;
// angka, persona, kunci jawaban, dan riwayat periode lalu dummy dan deterministik.
//
// Isi per survei ada di scripts/content/*.mjs; mesin pembangunnya di scripts/content/lib.mjs.
//
//   node scripts/build-content.mjs && node scripts/apply-probes.mjs && node scripts/apply-challenges.mjs &&
//   node scripts/render-questions.mjs
//   lalu  npm run seed:check && npm run db:reset
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KONSUMEN_SURVEYS } from './content/konsumen.mjs';
import { buildInstrument } from './content/lib.mjs';
import { PASAR_SURVEYS } from './content/pasar.mjs';
import { PROPERTI_SURVEYS } from './content/properti.mjs';
import { SKDU } from './content/skdu.mjs';

const root = join(import.meta.dirname, '..', 'seed');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const writeJson = (p, v) => writeFileSync(join(root, p), JSON.stringify(v, null, 2) + '\n');

const CLUSTERS = {
  pasar_harga: PASAR_SURVEYS,
  usaha_konsumen: [...KONSUMEN_SURVEYS, ...SKDU],
  properti: PROPERTI_SURVEYS,
};

// Survey-level texts (objective, pitfalls, checklist) written earlier are kept when a module gives none.
const oldMeta = {};
for (const c of Object.keys(CLUSTERS)) {
  const p = join(root, 'instruments', `${c}.json`);
  if (existsSync(p)) for (const ins of readJson(`instruments/${c}.json`)) oldMeta[ins.survey_key] = ins.meta;
}

for (const [cluster, specs] of Object.entries(CLUSTERS)) {
  const instruments = [];
  const personas = [];
  for (const spec of specs) {
    const meta = { ...(oldMeta[spec.survey_key] ?? {}), ...(spec.meta ?? {}) };
    if (!meta.current_label) throw new Error(`${spec.survey_key}: meta belum ada`);
    // Every percent group needs a label; groups without one are named after their first question.
    const labelled = new Set((meta.groups ?? []).map((g) => g.id));
    const extra = [];
    for (const q of spec.questions)
      if (q.group && !labelled.has(q.group)) {
        labelled.add(q.group);
        extra.push({ id: q.group, label: `${q.label.replace(/:.*$/, '')} (total 100%)` });
      }
    const built = buildInstrument({ ...spec, meta: { ...meta, groups: [...(meta.groups ?? []), ...extra] } });
    instruments.push(built.instrument);
    personas.push(...built.personas);
    const n = built.personas.map((p) => Object.keys(p.answer_key).length);
    console.log(`${spec.survey_key}: ${built.instrument.questions.length} pertanyaan; persona menjawab ${n.join('/')}`);
  }
  writeJson(`instruments/${cluster}.json`, instruments);
  writeJson(`personas/${cluster}.json`, personas);
}
