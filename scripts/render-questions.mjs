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
const TYPE = { price: 'Harga', number: 'Angka', percent: 'Persen', choice: 'Pilihan', scale5: 'Skala 5', text: 'Teks' };
const esc = (s) => String(s).replace(/\|/g, '\\|');

const SURVEYS = [
  [
    'pihps-trad',
    'PIHPS Pasar Tradisional',
    'TOR PIHPS-Pasar Trad, Lampiran I (formulir survei).',
    'Semua 21 baris komoditas di formulir. Formulir berupa tabel, jadi kalimat tanya disusun dari kolom komoditas dan kualitas. Komoditas yang tidak dijual dibiarkan kosong, bukan 0.',
  ],
  [
    'pihps-pb',
    'PIHPS Pedagang Besar',
    'TOR PIHPS-Pedagang Besar, Lampiran II (kategori pedagang besar + formulir survei).',
    'Kategori pedagang besar sebagai pembuka, lalu semua 21 baris komoditas (harga grosir).',
  ],
  [
    'pihps-pasokan',
    'PIHPS Data Pasokan',
    'TOR PIHPS Pasokan 2020, Lampiran 1.',
    'Semua baris komoditas di formulir. Pasokan = barang masuk (inflow) yang diakumulasi dari Kamis minggu lalu sampai Rabu. Pertanyaan penyebab naik/turunnya pasokan ditambahkan karena TOR mewajibkan penggalian informasinya.',
  ],
  [
    'sph',
    'SPH (Formulir I, pasar tradisional)',
    'TOR SPH 2026, Lampiran 2 Formulir I.',
    'Formulir lengkap berisi 58 komoditas, terlalu panjang untuk satu wawancara, jadi dipilih 20 komoditas yang mewakili, termasuk satuan yang sering menjebak (per bungkus, per pack, per tabung, telur per butir). Alasan perubahan harga wajib diisi bila harga berubah, dan jawaban "sama" wajib dikonfirmasi "sama dengan periode kapan".',
  ],
  [
    'spe',
    'SPE',
    'Kuesioner SPE periode Januari 2026.',
    'Semua pertanyaan bertanda bintang (1a–2c dan 4a–7), ditambah omzet sebagai pembuka. Kotak "…%" pada jawaban Naik/Turun dijadikan pertanyaan besaran persen yang muncul bila jawabannya naik atau turun. Alasan di kuesioner boleh lebih dari satu; di simulasi dicatat satu alasan utama.',
  ],
  [
    'sk',
    'SK',
    'Kuesioner SK 2026 18 kota.',
    'Teks apa adanya. Bagian alasan (boleh lebih dari satu) tidak dijadikan pertanyaan tersendiri. Porsi C5 harus berjumlah 100%.',
  ],
  [
    'skdu',
    'SKDU (sektor Perdagangan Besar dan Eceran)',
    'Kuesioner SKDU TW I-2026 Perdagangan Besar dan Eceran (bintang yang sama ada di sektor Industri Pengolahan).',
    'Peluang latihan QC: margin minimum (VI.5) lebih besar dari margin saat ini (VI.4) layak di-probing.',
  ],
  [
    'shpr-primer',
    'SHPR Primer (pengembang)',
    'Kuesioner SHPR 2026. Tidak ada bintang.',
    'Tipe kecil: LB s.d. 36 m²; menengah: >36–70 m²; besar: >70 m². Porsi pembiayaan konsumen harus berjumlah 100%. Harga rumah memakai tiga konfirmasi (diskon, bonus, spesifikasi).',
  ],
  [
    'shpr-sekunder',
    'SHPR Sekunder (broker, segmen menengah)',
    'Kuesioner SHPR Sekunder 2026. Tidak ada bintang.',
    'Segmen menengah (LB ≥80 s.d. 150 m²). Harga penawaran, harga transaksi, dan perkiraan harga memakai tiga konfirmasi.',
  ],
  [
    'ppkom',
    'PPKom (Perkantoran sewa)',
    'Kuesioner PPKom 2026 Perkantoran (6 jenis properti lainnya juga sudah dibaca, tanpa bintang).',
    'Harga sewa, service charge, dan perkiraan harga sewa memakai tiga konfirmasi.',
  ],
];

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
const stars = (k) => byKey[k].questions.filter((q) => q.star).length;
lines.push('# Usulan daftar pertanyaan simulasi (dari kuesioner dan TOR BI)');
lines.push('');
lines.push(
  'Versi terpasang di aplikasi per 3 November 2026. Dokumen ini dibuat otomatis dari isi aplikasi (`node scripts/render-questions.mjs`), jadi isinya sama persis dengan yang dilihat peserta.',
);
lines.push('');
lines.push('**Tanda:**');
lines.push('- ★ = pertanyaan bertanda bintang di PDF BI (wajib masuk).');
lines.push('- Tanpa tanda = tambahan agar alur wawancara mengalir.');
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
lines.push('| Survei | Jumlah pertanyaan | Bertanda bintang | Bersyarat |');
lines.push('| --- | --- | --- | --- |');
for (const [k, name] of SURVEYS)
  lines.push(
    `| ${name} | ${total(k)} | ${stars(k) || '-'} | ${byKey[k].questions.filter((q) => q.skip_logic).length || '-'} |`,
  );
lines.push('');
lines.push('Bintang yang ditemukan di PDF:');
lines.push('- **SK:** B4, B6, B9.');
lines.push(
  '- **SPE:** seluruh bagian "Ekspektasi Penjualan" (1a–2c) dan "Ekspektasi Harga Jual Produk Utama dan Inflasi" (4a–7).',
);
lines.push('- **SKDU:** VI.2 (a, b, c), VI.4, VI.5.');
lines.push('- **PIHPS (3 jenis), SPH, SHPR Primer, SHPR Sekunder, PPKom:** tidak ada bintang.');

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
  lines.push(`| No | | Pertanyaan | Jawaban | Pilihan / satuan |${anyCond ? ' Muncul bila |' : ''}`);
  lines.push(`| --- | --- | --- | --- | --- |${anyCond ? ' --- |' : ''}`);
  qs.forEach((q, i) => {
    const text = `${q.composed ? '*(disusun)* ' : ''}${esc(q.text_verbatim)}`;
    const group = q.percent_group ? ' (total grup = 100%)' : '';
    const row = `| ${i + 1} | ${q.star ? '★' : ''} | ${text} | ${TYPE[q.answer_type] ?? q.answer_type} | ${choices(q)}${group} |`;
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
lines.push('');

writeFileSync(join(here, 'docs', 'usulan-pertanyaan-bi.md'), lines.join('\n'));
console.log('docs/usulan-pertanyaan-bi.md ditulis');
