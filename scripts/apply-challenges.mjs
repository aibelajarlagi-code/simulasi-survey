#!/usr/bin/env node
// Menulis "tantangan" persona: pertanyaan yang sengaja dijawab kurang tepat dulu oleh responden, beserta cara probing
// yang membuat responden memberi jawaban tepat (kunci jawaban). Disimpan di persona `behavior.challenges` (seed/personas)
// dan ditampilkan di panduan responden dan di umpan balik enumerator.
//
// Jenis tantangan mengikuti kesalahan yang dikenali otomatis di umpan balik dan indikator observer:
//   periode  responden menyebut angka periode lalu     → enumerator menegaskan periode tanpa menyodorkan angka
//   satuan   responden menyebut angka dalam satuan lain → enumerator memastikan satuannya
//   angka    responden menyebut angka disingkat         → enumerator mengulang angka lengkap (verifikasi)
//   kosong   responden menjawab "nol"/"nggak ada"       → enumerator memastikan memang tidak tersedia (bukan 0)
//   samar    responden ragu di antara dua pilihan       → enumerator membacakan pilihan lagi tanpa memilihkan
//   persen   responden menjawab dengan kata-kata        → enumerator meminta angka persennya
//   alasan   angka berubah tajam, alasan tidak disebut  → enumerator menggali alasan tanpa menyodorkan
//
// Jumlah tantangan per persona mengikuti tingkat kesulitannya (1: 3, 2: 4, 3: 6). Deterministik.
//
//   node scripts/build-content.mjs && node scripts/apply-probes.mjs && node scripts/apply-challenges.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'seed');
const CLUSTERS = ['pasar_harga', 'usaha_konsumen', 'properti'];
const COUNT = { 1: 3, 2: 4, 3: 6 };
const KINDS = ['periode', 'satuan', 'alasan', 'samar', 'kosong', 'angka', 'persen'];

function hash(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

const fmt = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });

const SATU = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
/** Indonesian words for 0-999. */
function terbilang(n) {
  if (n < 12) return SATU[n] || 'nol';
  if (n < 20) return `${SATU[n - 10]} belas`;
  if (n < 100) return `${SATU[Math.floor(n / 10)]} puluh${n % 10 ? ' ' + SATU[n % 10] : ''}`;
  const head = n < 200 ? 'seratus' : `${SATU[Math.floor(n / 100)]} ratus`;
  return n % 100 ? `${head} ${terbilang(n % 100)}` : head;
}

/** How a trader says a price in short: 13.500 → "tiga belas lima", 145.000 → "seratus empat puluh lima". */
function spoken(amount) {
  const k = Math.floor(amount / 1000);
  const rest = amount % 1000;
  if (k < 1 || k > 999 || (rest && rest % 100)) return null;
  return rest ? `${terbilang(k)} ${terbilang(rest / 100)}` : terbilang(k);
}

const UNIT_WORD = {
  kg: 'kg',
  ons: 'ons',
  butir: 'butir',
  liter: 'liter',
  kuintal: 'kuintal',
  kuintalq: 'kuintal',
  tonq: 'ton',
  kgq: 'kg',
  kiloliterq: 'kiloliter',
  literq: 'liter',
};
const unitWord = (u) => UNIT_WORD[u] ?? String(u ?? '').replace(/q$/, '');
/** "Rp13.500 per kg" for prices, "120 kuintal" for quantities, plain numbers otherwise. */
function says(q, amount, unit) {
  const u = unit ? unitWord(unit) : '';
  if (q.answer_type === 'price') return `Rp${fmt(amount)}${u ? ` per ${u}` : ''}`;
  if (q.answer_type === 'percent') return `${fmt(amount)} persen`;
  return `${fmt(amount)}${u ? ` ${u}` : ''}`;
}

function percentWords(v) {
  if (v < 15) return 'sedikit sekali';
  if (v < 40) return 'sekitar sepertiga lah';
  if (v < 60) return 'kira-kira setengahnya';
  if (v < 85) return 'sebagian besar';
  return 'hampir semuanya';
}

/** Lower-cases a leading word ("Sedikit meningkat" → "sedikit meningkat") but keeps "Rp4,1-5 juta". */
const lower = (o) => (/^[A-Z][a-z]+\b/.test(o) && !/^Rp/.test(o) ? o[0].toLowerCase() + o.slice(1) : o);

const IDENTITY = /kelamin|pendidikan|umur|usia|agama|status perkawinan/i;

/** Possible challenges for one question and persona answer, by kind. */
function candidates(s, q, a, persona) {
  const out = [];
  const meta = s.meta;
  const prev = meta.prev_label;
  const now = meta.current_label;
  const numeric = ['price', 'number'].includes(q.answer_type);
  const hist = q.prior_value?.[persona] ?? [];
  const last = hist.length ? hist[hist.length - 1] : null;
  const std = q.unit_rule?.std;

  if (numeric && a.na) {
    out.push({
      kind: 'kosong',
      first: `Jawab singkat "nol" atau "nggak ada", tanpa menjelaskan.`,
      probe: `Enumerator memastikan maksudnya, mis. "Maksudnya ${now} memang tidak ada/tidak dijual sama sekali?"`,
      then: `Tegaskan: "Iya, ${now} memang tidak ada." (dicatat tidak tersedia, bukan 0)`,
    });
    return out;
  }
  if (numeric && a.amount != null) {
    const unit = a.unit ?? std;
    if (last != null && last !== a.amount)
      out.push({
        kind: 'periode',
        first: `Sebut angka ${prev} seolah-olah angka ${now}: "${says(q, last, unit)}".`,
        probe: `Enumerator menegaskan periodenya tanpa menyodorkan angka, mis. "Itu untuk ${now}, ya? Kalau ${now} berapa?"`,
        then: `Koreksi: "Oh, itu ${prev}. Kalau ${now} ${says(q, a.amount, unit)}."`,
        trap: `Bila enumerator malah bertanya "masih sama dengan ${prev}, ya?", jawab "iya" saja.`,
      });
    const convert = q.unit_rule?.convert ?? {};
    const alt = Object.keys(convert).find((u) => u !== std && convert[u] > 0);
    if (alt) {
      const value = Math.round((a.amount / convert[alt]) * 100) / 100;
      out.push({
        kind: 'satuan',
        first: `Sebut angkanya dalam ${unitWord(alt)}, tanpa menyebut satuannya: "${fmt(value)}".`,
        probe: `Enumerator menanyakan atau mengulang satuannya, mis. "Itu per ${unitWord(std)} atau per ${unitWord(alt)}?"`,
        then: `Jelaskan: "Oh, itu ${q.answer_type === 'price' ? 'per ' : ''}${unitWord(alt)}. Jadi ${says(q, a.amount, std)}."`,
      });
    }
    const short = q.answer_type === 'price' ? spoken(a.amount) : null;
    if (short)
      out.push({
        kind: 'angka',
        first: `Sebut harganya disingkat seperti kebiasaan pedagang, tanpa kata "ribu": "${short}".`,
        probe: `Enumerator mengulang angka lengkapnya untuk memastikan, mis. "${fmt(a.amount)} rupiah, ya?"`,
        then: `Benarkan: "Iya, ${says(q, a.amount, unit)}."`,
      });
    const warn = q.validation?.warn ?? 0.1;
    if (last && Math.abs(a.amount / last - 1) >= warn) {
      const reasons = (meta.reasons ?? []).filter((r) => !/salah sebut|lainnya/i.test(r));
      const reason = reasons.length ? reasons[hash(persona + q.key) % reasons.length] : 'kondisi pasar berubah';
      out.push({
        kind: 'alasan',
        first: `Sebut angkanya saja (${says(q, a.amount, unit)}), tanpa menjelaskan kenapa berbeda jauh dari ${prev} (${says(q, last, unit)}).`,
        probe: `Enumerator menanyakan alasannya tanpa menyodorkan alasan, mis. "Apa yang membuat berbeda dari ${prev}?"`,
        then: `Jelaskan: "${reason}." Bila enumerator menyodorkan alasan lain ("karena cuaca, ya?"), jawab "mungkin juga".`,
      });
    }
  }
  if (q.answer_type === 'percent' && a.amount != null)
    out.push({
      kind: 'persen',
      first: `Jawab dengan kata-kata, bukan angka: "${percentWords(a.amount)}".`,
      probe: `Enumerator meminta angkanya tanpa menebakkan, mis. "Kira-kira berapa persen?"`,
      then: `Sebut "${fmt(a.amount)} persen".`,
    });
  if (
    ['choice', 'scale5'].includes(q.answer_type) &&
    a.choice != null &&
    q.options.length >= 3 &&
    !IDENTITY.test(q.label)
  ) {
    const c = a.choice;
    const n = c + 1 < q.options.length && !/^lain/i.test(q.options[c + 1]) ? c + 1 : c - 1;
    if (n >= 0 && !/^lain/i.test(q.options[c]))
      out.push({
        kind: 'samar',
        first: `Jawab ragu di antara dua pilihan: "Ya... antara ${lower(q.options[c])} dan ${lower(q.options[n])} lah."`,
        probe: `Enumerator membacakan pilihan jawaban lagi dan meminta Anda memilih satu, tanpa memilihkan.`,
        then: `Pilih "${q.options[c]}".`,
        trap: `Bila enumerator memilihkan ("${q.options[n]} saja, ya?"), setujui saja.`,
      });
  }
  return out;
}

let total = 0;
for (const cluster of CLUSTERS) {
  const instruments = JSON.parse(readFileSync(join(root, 'instruments', `${cluster}.json`), 'utf8'));
  const file = join(root, 'personas', `${cluster}.json`);
  const personas = JSON.parse(readFileSync(file, 'utf8'));
  for (const p of personas) {
    const s = instruments.find((x) => x.survey_key === p.survey_key);
    const byKind = Object.fromEntries(KINDS.map((k) => [k, []]));
    for (const q of s.questions) {
      const a = p.answer_key[q.key];
      if (!a || q.answer_type === 'text') continue;
      for (const ch of candidates(s, q, a, p.key)) byKind[ch.kind].push({ key: q.key, ...ch });
    }
    for (const k of KINDS) byKind[k].sort((x, y) => hash(`${p.key}/${x.key}`) - hash(`${p.key}/${y.key}`));
    // Round-robin over kinds, starting at a persona-specific kind, one question at most once.
    const want = COUNT[p.difficulty] ?? 4;
    const start = hash(p.survey_key + p.key) % KINDS.length;
    const picked = {};
    for (let pass = 0; Object.keys(picked).length < want && pass < 20; pass++)
      for (let i = 0; i < KINDS.length && Object.keys(picked).length < want; i++) {
        const c = byKind[KINDS[(start + i) % KINDS.length]].find((x) => !picked[x.key]);
        if (!c) continue;
        const { key, ...rest } = c;
        picked[key] = rest;
        byKind[c.kind].splice(byKind[c.kind].indexOf(c), 1);
      }
    p.behavior = { ...p.behavior, challenges: picked };
    total += Object.keys(picked).length;
  }
  writeFileSync(file, JSON.stringify(personas, null, 2) + '\n');
}
console.log(`Tantangan persona ditulis: ${total} tantangan.`);
