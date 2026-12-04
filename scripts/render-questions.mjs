#!/usr/bin/env node
// Menulis docs/usulan-pertanyaan-bi.md dari isi seed/instruments (yang terpasang di aplikasi), supaya dokumen
// selalu sama dengan aplikasi. Jalankan lagi setiap kali scripts/build-content.mjs mengubah konten.
//   node scripts/render-questions.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = join(import.meta.dirname, '..');
const read = (p) => JSON.parse(readFileSync(join(here, 'seed', p), 'utf8'));
const instruments = ['pasar_harga', 'usaha_konsumen', 'properti'].flatMap((c) => read(`instruments/${c}.json`));
const byKey = Object.fromEntries(instruments.map((i) => [i.survey_key, i]));

const UNIT = {
  kg: 'per kg',
  ons: 'per ons',
  kuintal: 'per kuintal',
  liter: 'per liter',
  butir: 'per butir',
  bungkus: 'per bungkus',
  pack: 'per pack',
  tabung: 'per tabung',
  kuintalq: 'kuintal',
  tonq: 'ton',
  kgq: 'kg',
  kiloliterq: 'kiloliter',
  literq: 'liter',
};
const TYPE = {
  price: 'Harga',
  number: 'Angka',
  percent: 'Persen',
  choice: 'Pilihan',
  scale5: 'Skala 5',
  multi_choice: 'Pilihan ganda',
  text: 'Teks',
};
const esc = (s) => String(s).replace(/\|/g, '\\|');

// Source and notes per survey family (matched on the survey code prefix).
const FAMILIES = [
  [
    'pihps-trad',
    'TOR PIHPS-Pasar Trad, Lampiran I (formulir survei).',
    'Identitas pasar dan pedagang, lalu semua 21 baris komoditas. Komoditas yang tidak dijual pedagang diisi "tidak tersedia", bukan 0.',
  ],
  [
    'pihps-pb',
    'TOR PIHPS-Pedagang Besar, Lampiran II.',
    'Identitas dan kategori pedagang besar, lalu semua 21 baris komoditas (harga grosir).',
  ],
  [
    'pihps-produsen',
    'TOR PIHPS Harga Produsen 2025 (KPw BI Riau), Lampiran 1.',
    'Identitas produsen, lalu 20 baris komoditas (bawang putih tidak dipantau di tingkat produsen). Dicacah bulanan tanggal 15-20; komoditas yang tidak diproduksi diisi "tidak tersedia".',
  ],
  [
    'pihps-pasokan',
    'TOR PIHPS Pasokan, Lampiran 1.',
    'Pasokan = barang masuk dari Kamis minggu lalu sampai Rabu. Pertanyaan penyebab naik/turunnya pasokan ditambahkan karena TOR mewajibkan penggalian informasinya.',
  ],
  [
    'sph',
    'TOR SPH 2026, Lampiran 2 Formulir I.',
    'Seluruh 58 kelompok komoditas. Pertanyaan pembuka menanyakan kelompok yang dijual; hanya baris kelompok itu yang muncul. Setiap perubahan harga wajib alasan.',
  ],
  [
    'spe',
    'Kuesioner SPE 2026.',
    'Seluruh pertanyaan. Bulan pada kuesioner (Januari/Februari 2026) disesuaikan ke periode simulasi: realisasi November 2026, perkiraan Desember 2026. Perincian penjualan hanya untuk kelompok barang yang dijual responden.',
  ],
  ['sk', 'Kuesioner SK 2026 (Oktober).', 'Seluruh pertanyaan bagian A, B, dan C. Porsi C5 harus berjumlah 100%.'],
  [
    'skdu',
    'Kuesioner SKDU TW I-2026 per sektor.',
    'Seluruh pertanyaan sektor ini. Bagian XI (aset) hanya ditanyakan bila total penjualan 2025 paling banyak Rp15 miliar.',
  ],
  [
    'shpr-primer',
    'Kuesioner SHPR Primer 2026.',
    'Tabel rincian diisi per tipe unit (1 sampai 3 tipe, sesuai jawaban pembuka). Bagian V (diisi sendiri oleh petugas survei) tidak dimasukkan karena bukan pertanyaan ke responden. Harga rumah memakai tiga konfirmasi (diskon, bonus, spesifikasi).',
  ],
  [
    'ppkom',
    'Kuesioner PPKom 2026 per jenis properti.',
    'Tabel C.1 hanya diisi untuk baris (tipe unit, lantai, tipe kamar) yang dimiliki properti. Harga sewa/jual dan service charge memakai tiga konfirmasi.',
  ],
];
const familyOf = (k) => FAMILIES.find(([p]) => k === p || k.startsWith(p + '-'));
const SURVEYS = instruments.map((ins) => {
  const [, source, note] = familyOf(ins.survey_key) ?? [null, '-', ''];
  return [ins.survey_key, ins.title, source, note];
});

function choices(q) {
  if (q.options?.length) return q.options.map(esc).join(' / ');
  const units = (q.unit_options ?? []).map((u) => UNIT[u] ?? u);
  return esc(units.join(' / '));
}
function condition(q, qs) {
  if (!q.skip_logic?.any?.length) return '';
  return q.skip_logic.any
    .map((c) => {
      const src = qs.find((x) => x.key === c.q);
      return `no. ${qs.indexOf(src) + 1} = ${c.in.map((i) => src.options[i]).join(' / ')}`;
    })
    .join(' atau ');
}

const lines = [];
const total = (k) => byKey[k].questions.length;
lines.push('# Usulan daftar pertanyaan simulasi (dari kuesioner dan TOR BI)');
lines.push('');
lines.push(
  'Versi terpasang di aplikasi per 4 Desember 2026: seluruh pertanyaan kuesioner BI 2026 kecuali SHPR Sekunder (tidak ada di Riau), dengan latar Riau. Dokumen ini dibuat otomatis dari isi aplikasi (`node scripts/render-questions.mjs`), jadi isinya sama persis dengan yang dilihat peserta.',
);
lines.push('');
lines.push('**Tanda:**');
lines.push('- Pertanyaan pembuka yang menentukan baris tabel (komoditas, tipe unit, lantai) ditandai *(disusun)*.');
lines.push(
  '- *(disusun)* = formulir BI hanya berupa tabel tanpa kalimat tanya, jadi kalimatnya disusun dari judul kolom dan aturan TOR. Kalimatnya sengaja tidak mengarahkan; TOR SPH melarang pertanyaan seperti "apakah harga X masih sama dengan minggu lalu?".',
);
lines.push(
  '- **Muncul bila** = pertanyaan bersyarat. Pertanyaan ini hanya tampil bila jawaban pertanyaan yang disebut cocok. Bila tidak tampil, pertanyaan itu tidak wajib dan tidak tercatat.',
);
lines.push('- Teks lain diambil apa adanya dari kuesioner.');
lines.push('');
lines.push('Semua angka jawaban, persona, dan riwayat periode lalu adalah data dummy.');
lines.push('');
lines.push('## Ringkasan');
lines.push('');
lines.push('| Survei | Jumlah pertanyaan | Bersyarat |');
lines.push('| --- | --- | --- |');
for (const [k, name] of SURVEYS)
  lines.push(`| ${name} | ${total(k)} | ${byKey[k].questions.filter((q) => q.skip_logic).length || '-'} |`);
SURVEYS.forEach(([k, name, source, note], n) => {
  const ins = byKey[k];
  const qs = ins.questions;
  const anyCond = qs.some((q) => q.skip_logic);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push(`## ${n + 1}. ${name}`);
  lines.push('');
  lines.push(`**Sumber:** ${source}`);
  lines.push('');
  lines.push(
    `**Responden:** ${ins.meta.respondent_type ?? '-'} · **Frekuensi:** ${ins.meta.freq ?? '-'} · **Periode:** ${ins.meta.current_label ?? '-'} (dibandingkan ${ins.meta.prev_label ?? '-'})`,
  );
  lines.push('');
  lines.push(note);
  lines.push('');
  lines.push(`| No | Pertanyaan | Jawaban | Pilihan / satuan |${anyCond ? ' Muncul bila |' : ''}`);
  lines.push(`| --- | --- | --- | --- |${anyCond ? ' --- |' : ''}`);
  qs.forEach((q, i) => {
    const text = `${q.composed ? '*(disusun)* ' : ''}${esc(q.text_verbatim)}`;
    const group = q.percent_group ? ' (total grup = 100%)' : '';
    const row = `| ${i + 1} | ${text} | ${TYPE[q.answer_type] ?? q.answer_type} | ${choices(q)}${group} |`;
    lines.push(anyCond ? `${row} ${condition(q, qs)} |` : row);
  });
});

lines.push('');
lines.push('---');
lines.push('');
lines.push('## Catatan perubahan');
lines.push('');
lines.push('- **28 Okt:** usulan awal, maksimal 11 pertanyaan per survei.');
lines.push(
  '- **3 Nov:** keputusan pemilik produk: SPE memuat semua pertanyaan berbintang; pertanyaan bersyarat (skip logic) ditambahkan; besaran % SPE menjadi pertanyaan yang muncul saat jawaban naik/turun; SHPR Primer dan Sekunder sama-sama dipakai; PIHPS memuat semua komoditas formulir, SPH 20 komoditas.',
);
lines.push(
  '- **3 Nov:** kunci jawaban persona untuk grup persen (SK C5, SHPR Primer pembiayaan konsumen) dibetulkan agar berjumlah 100%.',
);
lines.push(
  '- **4 Des:** seluruh pertanyaan kuesioner BI 2026 dipakai (zip "TOR & Kuesioner"); SHPR Sekunder dihapus; SKDU per sektor (10) dan PPKom per jenis properti (7) menjadi survei sendiri; tabel hanya ditanyakan untuk baris milik persona; identitas responden ditanyakan dengan isian rekaan; latar dipindah ke Riau.',
);
lines.push('');

writeFileSync(join(here, 'docs', 'usulan-pertanyaan-bi.md'), lines.join('\n'));
console.log('docs/usulan-pertanyaan-bi.md ditulis');
