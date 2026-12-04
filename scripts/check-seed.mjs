#!/usr/bin/env node
// Pemeriksa konten seed (SPEC 8, 8A). Jalankan setiap kali konten dari BI dimasukkan ke seed/:
//   node scripts/check-seed.mjs
// KESALAHAN membuat simulasi rusak (kunci jawaban hilang, kartu/aturan menunjuk survei yang tidak ada) dan
// mengakhiri skrip dengan kode 1. PERINGATAN menyimpang dari SPEC tetapi aplikasi tetap berjalan.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'seed');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const errors = [];
const warnings = [];

const event = read('event.json');
const clusters = event.clusters.map((c) => c.key);
const CHOICE = ['choice', 'scale5', 'multi_choice'];

const surveys = new Map();
for (const c of clusters) {
  const instruments = read(`instruments/${c}.json`);
  const personas = read(`personas/${c}.json`);
  const active = personas.filter((p) => !p.behavior?.reserve);
  if (active.length < 6 || active.length > 8)
    warnings.push(`${c}: ${active.length} persona aktif per klaster (SPEC 8: 6-8).`);
  for (const ins of instruments) {
    surveys.set(ins.survey_key, ins);
    const qs = ins.questions;
    if (qs.length < 5 || qs.length > 35)
      warnings.push(`${ins.survey_key}: ${qs.length} pertanyaan (batas 5-35, keputusan 3 Nov).`);
    const keys = new Set(qs.map((q) => q.key));
    if (keys.size !== qs.length) errors.push(`${ins.survey_key}: kunci pertanyaan ganda.`);
    for (const q of qs) {
      if (!q.text_verbatim?.trim()) errors.push(`${ins.survey_key}.${q.key}: teks pertanyaan kosong.`);
      if (CHOICE.includes(q.answer_type) && !(q.options ?? []).length)
        errors.push(`${ins.survey_key}.${q.key}: pertanyaan pilihan tanpa opsi.`);
      if (['price', 'number'].includes(q.answer_type) && !(q.unit_options ?? []).length)
        warnings.push(`${ins.survey_key}.${q.key}: tanpa pilihan satuan.`);
    }
    const ps = personas.filter((p) => p.survey_key === ins.survey_key);
    if (ps.filter((p) => !p.behavior?.reserve).length < 2)
      errors.push(`${ins.survey_key}: kurang dari 2 persona aktif (injeksi butuh 2 wawancara per tim).`);
    // Reserve personas cannot be interviewed (the app refuses them), so they need no answer key.
    for (const p of ps.filter((x) => !x.behavior?.reserve)) {
      for (const q of qs) {
        if (q.answer_type === 'text') continue;
        // Skip logic: a question the persona's own answers skip needs no key (and must not have one).
        const shown = (key, seen = new Set()) => {
          const x = qs.find((y) => y.key === key);
          if (!x?.skip_logic?.any?.length) return true;
          if (seen.has(key)) return false;
          seen.add(key);
          return x.skip_logic.any.some((c) => c.in.includes(p.answer_key?.[c.q]?.choice) && shown(c.q, seen));
        };
        if (!shown(q.key)) {
          if (p.answer_key?.[q.key])
            errors.push(`${ins.survey_key}/${p.key}: "${q.key}" terlewati skip logic tetapi punya kunci jawaban.`);
          continue;
        }
        if (!p.answer_key?.[q.key]) errors.push(`${ins.survey_key}/${p.key}: kunci jawaban "${q.key}" tidak ada.`);
        const hist = q.prior_value?.[p.key];
        if (!hist?.length) warnings.push(`${ins.survey_key}/${p.key}: tanpa nilai periode lalu untuk "${q.key}".`);
      }
      for (const k of Object.keys(p.answer_key ?? {}))
        if (!keys.has(k)) errors.push(`${ins.survey_key}/${p.key}: kunci jawaban "${k}" bukan pertanyaan survei ini.`);
      // Percent groups must add up to 100 in the answer key and in last period.
      const groups = new Map();
      for (const q of qs.filter((x) => x.percent_group))
        groups.set(q.percent_group, [...(groups.get(q.percent_group) ?? []), q]);
      for (const [g, members] of groups) {
        const key = members.reduce((a, q) => a + (p.answer_key?.[q.key]?.amount ?? 0), 0);
        if (Math.abs(key - 100) > 0.5)
          errors.push(`${ins.survey_key}/${p.key}: kunci grup persen "${g}" berjumlah ${key}, bukan 100.`);
        const last = members.map((q) => q.prior_value?.[p.key]?.at(-1));
        if (last.every((v) => typeof v === 'number')) {
          const sum = last.reduce((a, b) => a + b, 0);
          if (Math.abs(sum - 100) > 0.5)
            warnings.push(`${ins.survey_key}/${p.key}: periode lalu grup persen "${g}" berjumlah ${sum}, bukan 100.`);
        }
      }
    }
  }
}

for (const t of event.teams) {
  if (!surveys.has(t.survey_key)) errors.push(`${t.name}: survei "${t.survey_key}" tidak ada di instruments/.`);
  if (t.members.length !== 5) warnings.push(`${t.name}: ${t.members.length} anggota (SPEC 5.8: 5).`);
}

for (const f of readdirSync(join(root, 'injection_rules'))) {
  for (const r of read(`injection_rules/${f}`)) {
    const sk = r.target?.survey_key;
    if (sk && !surveys.has(sk)) errors.push(`injection_rules/${f} ${r.id}: survei "${sk}" tidak ada.`);
  }
}
const perSurvey = new Map();
for (const f of readdirSync(join(root, 'injection_rules')))
  for (const r of read(`injection_rules/${f}`))
    perSurvey.set(r.target?.survey_key, (perSurvey.get(r.target?.survey_key) ?? 0) + 1);
for (const t of event.teams)
  if ((perSurvey.get(t.survey_key) ?? 0) === 0)
    errors.push(`${t.name}: tidak ada templat injeksi untuk "${t.survey_key}".`);

const cards = read('inject_cards.json');
for (const k of cards) if (!(k.choices ?? []).length) errors.push(`Kartu "${k.key}": tanpa pilihan keputusan.`);

console.log(
  `Konten seed: ${surveys.size} survei, ${clusters.length} klaster, ${event.teams.length} tim, ${cards.length} kartu inject.`,
);
for (const w of warnings) console.log('PERINGATAN ' + w);
for (const e of errors) console.log('KESALAHAN ' + e);
console.log(errors.length ? `\n${errors.length} kesalahan harus diperbaiki.` : '\nTidak ada kesalahan.');
process.exit(errors.length ? 1 : 0);
