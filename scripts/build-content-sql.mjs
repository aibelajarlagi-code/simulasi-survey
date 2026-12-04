#!/usr/bin/env node
// Menulis .wrangler/content.sql: mengganti pertanyaan dan persona di database yang sudah berjalan dengan isi seed/
// terbaru, tanpa menyentuh event, PIN, tim, dan peserta. Pekerjaan tim (wawancara, data, temuan, aturan injeksi
// tim) ikut dihapus seperti Mode latihan, karena jawaban lama menunjuk ke pertanyaan lama. Fase acara tidak diubah.
//
//   node scripts/build-content-sql.mjs
//   npx wrangler d1 execute DB --local --file=.wrangler/content.sql      (lokal)
//   npx wrangler d1 execute survey-enumerator --remote --file=.wrangler/content.sql   (produksi, setelah disetujui)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildSeedStatements, toSqlText } from './seed-lib.mjs';

const EVENT = 'evt_sf2026';
const IV = `SELECT i.id FROM interviews i JOIN teams t ON t.id = i.team_id WHERE t.event_id = '${EVENT}'`;
const REC = `SELECT r.id FROM records r WHERE r.interview_id IN (${IV})`;
const TEAM = `SELECT id FROM teams WHERE event_id = '${EVENT}'`;
const INS = `SELECT i.id FROM instruments i JOIN clusters c ON c.id = i.cluster_id WHERE c.event_id = '${EVENT}'`;

// Same order as worker/lib/event.ts resetStatements: children before parents.
const reset = [
  `DELETE FROM qc_slips WHERE interview_id IN (${IV})`,
  `DELETE FROM handoffs WHERE interview_id IN (${IV})`,
  `DELETE FROM interview_photos WHERE interview_id IN (${IV})`,
  `DELETE FROM evidence WHERE interview_id IN (${IV})`,
  `DELETE FROM observations WHERE interview_id IN (${IV})`,
  `DELETE FROM audit_findings WHERE team_id IN (${TEAM})`,
  `DELETE FROM injection_rules WHERE team_id IN (${TEAM})`,
  `DELETE FROM queries WHERE record_id IN (${REC})`,
  `DELETE FROM photos WHERE record_id IN (${REC})`,
  `DELETE FROM record_versions WHERE record_id IN (${REC})`,
  `DELETE FROM records WHERE interview_id IN (${IV})`,
  `DELETE FROM interviews WHERE team_id IN (${TEAM})`,
  `DELETE FROM plan_checks WHERE team_id IN (${TEAM})`,
  `DELETE FROM activity WHERE team_id IN (${TEAM})`,
  `DELETE FROM field_plans WHERE team_id IN (${TEAM})`,
  `DELETE FROM commitments WHERE team_id IN (${TEAM})`,
  `DELETE FROM inject_dispatches WHERE team_id IN (${TEAM})`,
  `UPDATE teams SET revealed_at = NULL, findings_submitted_at = NULL, audit_opened_at = NULL WHERE event_id = '${EVENT}'`,
  `DELETE FROM questions WHERE instrument_id IN (${INS})`,
  `DELETE FROM personas WHERE instrument_id IN (${INS})`,
].map((sql) => ({ sql, params: [] }));

const all = await buildSeedStatements({ pin: 'tidak-dipakai' });
const content = all.filter((s) => /^INSERT INTO (questions|personas) /.test(s.sql));
// Instrument settings (period, labels, pitfalls) follow seed/ too (6 Nov: SK period stayed "Oktober" without this).
const sq = (v) => `'${String(v).replace(/'/g, "''")}'`;
const meta = ['pasar_harga', 'usaha_konsumen', 'properti'].flatMap((c) =>
  JSON.parse(readFileSync(`seed/instruments/${c}.json`, 'utf8')).map((ins) => ({
    sql: `UPDATE instruments SET meta = ${sq(JSON.stringify(ins.meta))} WHERE survey_key = ${sq(ins.survey_key)} AND id IN (${INS})`,
    params: [],
  })),
);
mkdirSync('.wrangler', { recursive: true });
writeFileSync('.wrangler/content.sql', toSqlText([...reset, ...meta, ...content]));
console.log(`.wrangler/content.sql: ${reset.length} pernyataan reset + ${content.length} pertanyaan/persona baru`);
