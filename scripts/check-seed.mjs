#!/usr/bin/env node
// Pemeriksa konten seed (SPEC 8, 8A). Jalankan setiap kali konten dari BI dimasukkan ke seed/:
//   node scripts/check-seed.mjs
// KESALAHAN membuat simulasi rusak (kunci jawaban hilang, kartu/aturan menunjuk survei yang tidak ada) dan
// mengakhiri skrip dengan kode 1. PERINGATAN menyimpang dari SPEC tetapi aplikasi tetap berjalan.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'seed');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const errors = [];
const warnings = [];

const event = read('event.json');
const clusters = event.clusters.map((c) => c.key);
const CHOICE = ['choice', 'scale5', 'multi_choice'];

const surveys = new Map();
const usableKeys = new Map();
for (const c of clusters) {
  const instruments = read(`instruments/${c}.json`);
  const personas = read(`personas/${c}.json`);
  for (const ins of instruments) {
    surveys.set(ins.survey_key, ins);
    const qs = ins.questions;
    // Seluruh pertanyaan kuesioner BI dipakai (keputusan 4 Des), jadi tidak ada batas atas jumlah pertanyaan.
    if (qs.length < 5) warnings.push(`${ins.survey_key}: hanya ${qs.length} pertanyaan.`);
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
    // Personas with an answer key can be given to participants; reserves without one cannot.
    const usable = ps.filter((x) => !x.behavior?.reserve || Object.keys(x.answer_key ?? {}).length);
    usableKeys.set(ins.survey_key, new Set(usable.map((x) => x.key)));
    if (usable.length < 4)
      warnings.push(
        `${ins.survey_key}: ${usable.length} persona berkunci jawaban; triad butuh 4 agar sesi 2 tidak mengulang.`,
      );
    let noHistory = 0;
    for (const p of usable) {
      for (const q of qs) {
        if (q.answer_type === 'text') continue;
        // Skip logic: a question the persona's own answers skip needs no key (and must not have one).
        const shown = (key, seen = new Set()) => {
          const x = qs.find((y) => y.key === key);
          if (!x?.skip_logic?.any?.length) return true;
          if (seen.has(key)) return false;
          seen.add(key);
          return x.skip_logic.any.some((c) => {
            const a = p.answer_key?.[c.q];
            const picked = a?.choices ?? (a?.choice != null ? [a.choice] : []);
            return picked.some((v) => c.in.includes(v)) && shown(c.q, seen);
          });
        };
        if (!shown(q.key)) {
          if (p.answer_key?.[q.key])
            errors.push(`${ins.survey_key}/${p.key}: "${q.key}" terlewati skip logic tetapi punya kunci jawaban.`);
          continue;
        }
        if (!p.answer_key?.[q.key]) errors.push(`${ins.survey_key}/${p.key}: kunci jawaban "${q.key}" tidak ada.`);
        // Identity items, years, and "Lainnya" items legitimately have no last-period value.
        if (!q.prior_value?.[p.key]?.length && q.answer_type !== 'multi_choice') noHistory++;
      }
      for (const k of Object.keys(p.answer_key ?? {}))
        if (!keys.has(k)) errors.push(`${ins.survey_key}/${p.key}: kunci jawaban "${k}" bukan pertanyaan survei ini.`);
      // Percent groups must add up to 100 in the answer key and in last period.
      const groups = new Map();
      for (const q of qs.filter((x) => x.percent_group))
        groups.set(q.percent_group, [...(groups.get(q.percent_group) ?? []), q]);
      for (const [g, members] of groups) {
        // A group the persona's skip logic hides entirely is not asked.
        if (!members.some((q) => p.answer_key?.[q.key])) continue;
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
    if (noHistory)
      console.log(
        `${ins.survey_key}: ${noHistory} jawaban persona tanpa nilai periode lalu (identitas, tahun, isian baru).`,
      );
  }
}

for (const t of event.teams) {
  if (!surveys.has(t.survey_key)) errors.push(`${t.name}: survei "${t.survey_key}" tidak ada di instruments/.`);
  if (t.members.length < 3 || t.members.length > 4)
    warnings.push(`${t.name}: ${t.members.length} anggota (kelompok: 3 atau 4).`);
  for (const m of t.members)
    for (const k of [m.persona1, m.persona2])
      if (!usableKeys.get(t.survey_key)?.has(k))
        errors.push(`${t.name}/${m.name}: persona "${k}" tidak ada atau belum punya kunci jawaban.`);
}

console.log(`Konten seed: ${surveys.size} survei, ${clusters.length} klaster, ${event.teams.length} tim.`);
for (const w of warnings) console.log('PERINGATAN ' + w);
for (const e of errors) console.log('KESALAHAN ' + e);
console.log(errors.length ? `\n${errors.length} kesalahan harus diperbaiki.` : '\nTidak ada kesalahan.');
process.exit(errors.length ? 1 : 0);
