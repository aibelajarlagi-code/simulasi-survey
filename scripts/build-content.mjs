#!/usr/bin/env node
// Membangun ulang daftar pertanyaan (seed/instruments) dan kunci jawaban persona (seed/personas) dari
// kuesioner BI yang disetujui 3 Nov 2026 (docs/usulan-pertanyaan-bi.md, ditambah keputusan pemilik produk):
// teks asli BI untuk pertanyaan bertanda bintang dan pertanyaan tambahan, seluruh komoditas PIHPS, SPE lengkap
// dengan skip logic. Angka jawaban, riwayat, dan persona tetap dummy.
//
// Data lama dipertahankan untuk kunci pertanyaan yang sama (atau yang dipetakan lewat `from`), sehingga riwayat
// dan kunci jawaban yang sudah dipakai di tes dan gladi tidak berubah. Pertanyaan baru dibangkitkan secara
// deterministik dari kode survei, persona, dan kunci pertanyaan.
//
//   node scripts/build-content.mjs        lalu  npm run seed:check && npm run db:reset
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'seed');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const writeJson = (p, v) => writeFileSync(join(root, p), JSON.stringify(v, null, 2) + '\n');

// ---------- Deterministic randomness ----------

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const roundTo = (v, step) => Math.round(v / step) * step;
const fix = (v) => Math.round(v * 1e6) / 1e6;

// ---------- Question builders ----------

const UNIT_KG = { units: ['kg', 'ons'], rule: { std: 'kg', convert: { kg: 1, ons: 10 } } };
const UNIT_KG_BUTIR = { units: ['kg', 'butir'], rule: { std: 'kg', convert: { kg: 1, butir: 15 } } };
const UNIT_KG_GROSIR = { units: ['kg', 'kuintal'], rule: { std: 'kg', convert: { kg: 1, kuintal: 0.01 } } };
const UNIT_LITER = { units: ['liter'], rule: { std: 'liter', convert: { liter: 1 } } };
const UNIT_QTY = {
  units: ['kuintalq', 'tonq', 'kgq'],
  rule: { std: 'kuintalq', convert: { kuintalq: 1, tonq: 10, kgq: 0.01 } },
};
const PRICE_KIND = {
  stabil: { warn: 0.05, alert: 0.1, vol: 0.008, round: 100 },
  sedang: { warn: 0.08, alert: 0.2, vol: 0.02, round: 500 },
  daging: { warn: 0.05, alert: 0.1, vol: 0.008, round: 1000 },
  gejolak: { warn: 0.12, alert: 0.3, vol: 0.06, round: 500 },
};
const NAIK_TETAP_TURUN = ['Naik', 'Tetap', 'Turun'];
const SCORE3 = [1, 0, -1];

/** Price of one commodity row. */
function price(key, label, text, base, kind, unit = UNIT_KG, extra = {}) {
  const k = PRICE_KIND[kind];
  return {
    key,
    label,
    text,
    type: 'price',
    unit,
    base,
    validation: {
      warn: k.warn,
      alert: k.alert,
      min: roundTo(base * 0.2, k.round),
      max: roundTo(base * 4, k.round),
      round: k.round,
      vol: k.vol,
      na: 'Tidak tersedia',
      required: true,
    },
    blank: true,
    ...extra,
  };
}
function number(key, label, text, base, unitLabel, v, extra = {}) {
  return {
    key,
    label,
    text,
    type: 'number',
    unit: { units: [unitLabel], rule: {} },
    base,
    validation: {
      warn: v.warn,
      alert: v.alert,
      min: fix(base * 0.2),
      max: fix(base * 4),
      round: v.round,
      vol: v.vol,
      required: true,
      ...(v.extra ?? {}),
    },
    ...extra,
  };
}
function percent(key, label, text, base, v = {}, extra = {}) {
  return {
    key,
    label,
    text,
    type: 'percent',
    unit: { units: ['%'], rule: {} },
    base,
    validation: { warnPP: v.warnPP ?? 5, min: 0, max: 100, round: v.round ?? 1, vol: v.vol ?? 1, required: true },
    ...extra,
  };
}
function choice(key, label, text, options, ordinal, extra = {}) {
  return {
    key,
    label,
    text,
    type: extra.scale5 ? 'scale5' : 'choice',
    options,
    validation: ordinal
      ? { ordinal: true, ...(options.length === 3 ? { score: SCORE3 } : {}), required: true }
      : { ordinal: false, required: true },
    ...extra,
  };
}
function text(key, label, textValue, required = false) {
  return { key, label, text: textValue, type: 'text', validation: { required } };
}
const showIf = (...conds) => ({ any: conds.map(([q, values]) => ({ q, in: values })) });

// ---------- Surveys ----------

const BERAS = [
  ['beras_medium', 'Beras kualitas medium I', 13500, 'stabil'],
  ['beras_medium2', 'Beras kualitas medium II', 13000, 'stabil'],
  ['beras_premium', 'Beras kualitas super I', 15500, 'stabil'],
  ['beras_super2', 'Beras kualitas super II', 15000, 'stabil'],
  ['beras_bawah1', 'Beras kualitas bawah I', 12000, 'stabil'],
  ['beras_bawah2', 'Beras kualitas bawah II', 11500, 'stabil'],
];
/** The 21 rows of the PIHPS form (Lampiran I), in form order. */
const PIHPS_ROWS = [
  ...BERAS,
  ['daging_sapi1', 'Daging sapi kualitas 1 (has dalam)', 140000, 'daging'],
  ['daging_sapi2', 'Daging sapi kualitas 2 (has luar)', 130000, 'daging'],
  ['daging_ayam', 'Daging ayam ras segar tanpa jeroan', 36000, 'sedang'],
  ['telur', 'Telur ayam ras segar', 29000, 'sedang', UNIT_KG_BUTIR],
  ['bawang_merah', 'Bawang merah lokal ukuran sedang', 36000, 'sedang'],
  ['bawang_putih', 'Bawang putih bonggol ukuran sedang', 40000, 'sedang'],
  ['cabai_merah_besar', 'Cabai merah besar segar', 40000, 'gejolak'],
  ['cabai_merah', 'Cabai merah keriting segar', 42000, 'gejolak'],
  ['cabai_rawit_hijau', 'Cabai rawit hijau segar', 35000, 'gejolak'],
  ['cabai_rawit', 'Cabai rawit merah segar', 38000, 'gejolak'],
  ['minyak', 'Minyak goreng curah', 17000, 'stabil', UNIT_LITER],
  ['minyak_kemasan1', 'Minyak goreng kemasan bermerk 1', 20000, 'stabil', UNIT_LITER],
  ['minyak_kemasan2', 'Minyak goreng kemasan bermerk 2', 19000, 'stabil', UNIT_LITER],
  ['gula', 'Gula pasir lokal', 18000, 'stabil'],
  ['gula_premium', 'Gula pasir kualitas premium', 19500, 'stabil'],
];
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const PIHPS_TRAD = PIHPS_ROWS.map(([key, label, base, kind, unit]) =>
  price(
    key,
    label,
    `Berapa harga jual ${lower(label)} hari ini?`,
    base,
    kind,
    unit ?? (kind === 'stabil' && key.startsWith('minyak') ? UNIT_LITER : UNIT_KG),
  ),
);

const PIHPS_PB = [
  choice(
    'kategori',
    'Kategori pedagang besar',
    'Kategori Pedagang Besar (pilih salah satu yang menggambarkan)',
    ['Pedagang campuran', 'Distributor', 'Subdistributor', 'Agen', 'Sub agen', 'Perkulakan', 'Eksportir', 'Importir'],
    false,
  ),
  ...PIHPS_ROWS.map(([key, label, base, kind, unit]) =>
    price(
      key,
      label,
      `Berapa harga jual grosir ${lower(label)} minggu ini?`,
      Math.round(base * 0.9),
      kind,
      unit === UNIT_LITER || key.startsWith('minyak') ? UNIT_LITER : key === 'telur' ? UNIT_KG : UNIT_KG_GROSIR,
    ),
  ),
];

const PASOKAN_ROWS = [
  ['pasokan_beras_bawah1', 'Beras kualitas bawah I', 300],
  ['pasokan_beras_bawah2', 'Beras kualitas bawah II', 260],
  ['pasokan_beras', 'Beras kualitas medium I', 1200],
  ['pasokan_beras_medium2', 'Beras kualitas medium II', 900],
  ['pasokan_beras_super1', 'Beras kualitas super I', 500],
  ['pasokan_beras_super2', 'Beras kualitas super II', 420],
  ['pasokan_daging_sapi', 'Daging sapi segar', 60],
  ['pasokan_daging_ayam', 'Daging ayam ras segar', 180],
  ['pasokan_telur', 'Telur ayam ras', 220],
  ['pasokan_bawang', 'Bawang merah lokal', 200],
  ['pasokan_bawang_putih', 'Bawang putih', 160],
  ['pasokan_cabai_merah_besar', 'Cabai merah besar segar', 90],
  ['pasokan_cabai_merah', 'Cabai merah keriting segar', 140],
  ['pasokan_cabai_rawit_hijau', 'Cabai rawit hijau segar', 70],
  ['pasokan_cabai_rawit', 'Cabai rawit merah segar', 90],
  ['pasokan_minyak1', 'Minyak goreng kemasan merk 1', 12, 'kiloliter'],
  ['pasokan_minyak2', 'Minyak goreng kemasan merk 2', 9, 'kiloliter'],
  ['pasokan_gula', 'Gula pasir lokal', 300],
  ['pasokan_gula_premium', 'Gula pasir premium', 150],
];
const PIHPS_PASOKAN = [
  ...PASOKAN_ROWS.map(([key, label, base, kl]) => ({
    ...number(
      key,
      label,
      `Berapa jumlah pasokan ${lower(label)} yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin?`,
      base,
      kl ? 'kiloliterq' : 'kuintalq',
      { warn: 0.25, alert: 0.5, round: kl ? 0.5 : 5, vol: 0.1 },
    ),
    unit: kl
      ? { units: ['kiloliterq', 'literq'], rule: { std: 'kiloliterq', convert: { kiloliterq: 1, literq: 0.001 } } }
      : UNIT_QTY,
  })),
  text('penyebab_pasokan', 'Penyebab naik/turunnya pasokan', 'Apa penyebab utama naik/turunnya pasokan minggu ini?'),
];

const SPH = [
  ['beras_medium', 'Beras kualitas medium I', 13600, 'stabil'],
  ['beras_super1', 'Beras kualitas super I', 15600, 'stabil'],
  ['minyak', 'Minyak goreng curah', 17500, 'stabil', UNIT_LITER],
  ['minyak_kemasan1', 'Minyak goreng kemasan bermerk 1', 20500, 'stabil', UNIT_LITER],
  [
    'mie_instan1',
    'Mie kering instan merek 1',
    3500,
    'stabil',
    { units: ['bungkus'], rule: { std: 'bungkus', convert: { bungkus: 1 } } },
  ],
  [
    'susu_bubuk1',
    'Susu bubuk instan merek 1',
    52000,
    'stabil',
    { units: ['pack'], rule: { std: 'pack', convert: { pack: 1 } } },
  ],
  ['daging_sapi', 'Daging sapi kualitas 1', 135000, 'daging'],
  ['daging_ayam', 'Daging ayam ras segar', 36500, 'sedang'],
  ['telur', 'Telur ayam ras segar', 29000, 'sedang', UNIT_KG_BUTIR],
  ['cabai_merah', 'Cabe merah keriting segar', 43000, 'gejolak'],
  ['cabai_rawit', 'Cabe rawit merah segar', 39000, 'gejolak'],
  ['bawang_merah', 'Bawang merah ukuran sedang', 36500, 'sedang'],
  ['bawang_putih', 'Bawang putih ukuran sedang', 40500, 'sedang'],
  ['tomat', 'Tomat segar', 14000, 'gejolak'],
  ['kentang', 'Kentang segar', 18000, 'sedang'],
  ['tempe', 'Tempe kuning bersih', 16000, 'stabil'],
  ['tahu_putih', 'Tahu mentah putih bersih', 12000, 'stabil'],
  ['ikan_bandeng', 'Ikan bandeng sedang segar', 38000, 'sedang'],
  ['gula', 'Gula pasir lokal', 18100, 'stabil'],
  [
    'elpiji_3kg',
    'Gas elpiji ukuran 3 kg',
    22000,
    'stabil',
    { units: ['tabung'], rule: { std: 'tabung', convert: { tabung: 1 } } },
  ],
].map(([key, label, base, kind, unit]) =>
  price(key, label, `Berapa harga jual ${lower(label)} saat ini?`, base, kind, unit ?? UNIT_KG),
);

// SPE: kuesioner Januari 2026. Bagian bertanda bintang lengkap (1a–2c, 4a–7) dengan skip logic.
const ALASAN_NAIK_JUAL = [
  'Permintaan luar negeri meningkat',
  'Permintaan dalam negeri meningkat',
  'Musim liburan sekolah',
  'Musim puasa dan persiapan lebaran',
  'Perayaan keagamaan (HBKN) a.l. Lebaran, Menyambut Natal, Nyepi dll',
  'Terdapat event tahunan (seperti: tahun baru, kemerdekaan, dll)',
  'Banyaknya program diskon',
  'Keadaan musim/cuaca yang mendukung',
  'Distribusi lancar',
  'Lain-lain',
];
const ALASAN_TURUN_JUAL = [
  'Permintaan luar negeri menurun',
  'Permintaan dalam negeri menurun',
  'Musim ujian sekolah',
  'Berakhirnya program diskon',
  'Keadaan musim/cuaca yang tidak mendukung',
  'Distribusi kurang lancar',
  'Persaingan dengan produk lain',
  'Kekurangan pasokan',
  'Lain-lain',
];
const ALASAN_NAIK_HARGA = [
  'Ketersediaan barang/jasa akan berkurang',
  'Dampak kenaikan harga BBM',
  'Dampak kenaikan TTL (Tarif Tenaga Listrik)',
  'Dampak kenaikan LPG',
  'Distribusi barang terganggu',
  'Suku bunga akan meningkat',
  'Kurs Rupiah akan melemah (Dollar akan meningkat)',
  'Pengaruh hari raya keagamaan, tahun baru',
  'Pengaruh tahun ajaran baru',
  'Lain-lain',
];
const ALASAN_TURUN_HARGA = [
  'Barang/jasa akan tersedia secara cukup',
  'Dampak penurunan harga BBM',
  'Dampak penurunan TTL (Tarif Tenaga Listrik)',
  'Dampak penurunan LPG',
  'Distribusi barang semakin lancar',
  'Suku bunga akan menurun',
  'Kurs Rupiah akan meningkat (Dollar akan melemah)',
  'Telah berlalunya hari raya keagamaan, tahun baru',
  'Lain-lain',
];
const TETAP_JUAL = [
  'Rata-rata Total Penjualan meningkat sama dengan kenaikan saat ini',
  'Rata-rata Total Penjualan tidak mengalami perubahan/tetap',
  'Rata-rata Total Penjualan menurun sama dengan penurunan saat ini',
];
const TETAP_HARGA = [
  'Tingkat inflasi meningkat sama dengan kenaikan saat ini',
  'Tidak ada perubahan harga (inflasi/deflasi)',
  'Tingkat deflasi sama dengan penurunan saat ini',
];

function speBlock(p, no, a, horizon, kind) {
  const jual = kind === 'jual';
  const tetap = jual ? TETAP_JUAL : TETAP_HARGA;
  const subject = jual ? 'rata-rata Total Penjualan' : 'harga barang/jasa secara umum';
  return [
    choice(
      `${p}`,
      `${no}a. ${jual ? 'Ekspektasi penjualan' : 'Perkiraan harga (IHK)'} ${horizon}`,
      a,
      NAIK_TETAP_TURUN,
      true,
      { star: true },
    ),
    choice(
      `${p}_tetap`,
      `${no}b. Makna "tetap"`,
      'Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja)',
      tetap,
      false,
      { star: true, showIf: showIf([p, [1]]) },
    ),
    percent(
      `${p}_pct`,
      `${no}. Besaran perubahan (%)`,
      `Berapa persen perubahan ${subject} tersebut?`,
      jual ? 6 : 2.5,
      { warnPP: jual ? 5 : 1.5, round: 0.1, vol: jual ? 1.5 : 0.3 },
      { star: true, composed: true, showIf: showIf([p, [0, 2]], [`${p}_tetap`, [0, 2]]) },
    ),
    choice(
      `${p}_naik`,
      `${no}c. Alasan naik`,
      'Apabila jawaban Saudara naik, sebutkan alasannya (alasan utama)',
      jual ? ALASAN_NAIK_JUAL : ALASAN_NAIK_HARGA,
      false,
      { star: true, showIf: showIf([p, [0]], [`${p}_tetap`, [0]]) },
    ),
    choice(
      `${p}_turun`,
      `${no}c. Alasan turun`,
      'Apabila jawaban Saudara turun, sebutkan alasannya (alasan utama)',
      jual ? ALASAN_TURUN_JUAL : ALASAN_TURUN_HARGA,
      false,
      { star: true, showIf: showIf([p, [2]], [`${p}_tetap`, [2]]) },
    ),
  ];
}
const SPE = [
  number(
    'omzet_jan',
    'Total omset penjualan Januari 2026',
    'Berapakah Total Omset Penjualan Perusahaan Saudara? (Januari 2026)',
    1200,
    'Rp juta',
    { warn: 0.15, alert: 0.3, round: 1, vol: 0.05, extra: { na: 'Tidak menjual' } },
  ),
  number(
    'omzet_feb',
    'Total omset penjualan Februari 2026 (perkiraan)',
    'Berapakah Total Omset Penjualan Perusahaan Saudara? (Februari 2026, angka perkiraan)',
    1180,
    'Rp juta',
    { warn: 0.15, alert: 0.3, round: 1, vol: 0.05 },
  ),
  choice(
    'alasan_omzet',
    'Alasan kenaikan/penurunan Januari 2026',
    'Alasan kenaikan / penurunan Januari 2026',
    [
      ...ALASAN_NAIK_JUAL.slice(0, -1).map((x) => `Naik: ${x}`),
      ...ALASAN_TURUN_JUAL.slice(0, -1).map((x) => `Turun: ${x}`),
      'Lain-lain',
    ],
    false,
  ),
  ...speBlock(
    'eksp_jual_3',
    1,
    'Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 3 bulan mendatang (bulan April 2026 dibandingkan dengan bulan Januari 2026)?',
    '3 bulan',
    'jual',
  ),
  ...speBlock(
    'eksp_jual_6',
    2,
    'Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 6 bulan mendatang (bulan Juli 2026 dibandingkan dengan bulan Januari 2026)?',
    '6 bulan',
    'jual',
  ),
  ...speBlock(
    'eksp_harga_3',
    4,
    'Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 3 bulan mendatang (bulan April 2026 dibandingkan dengan bulan Januari 2026)?',
    '3 bulan',
    'harga',
  ),
  ...speBlock(
    'eksp_harga_6',
    5,
    'Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 6 bulan mendatang (bulan Juli 2026 dibandingkan dengan bulan Januari 2026)?',
    '6 bulan',
    'harga',
  ),
  ...speBlock(
    'eksp_harga_12',
    6,
    'Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 12 bulan mendatang (bulan Januari 2027 dibandingkan dengan bulan Januari 2026)?',
    '12 bulan',
    'harga',
  ),
  ...[2025, 2026, 2027].map((y) =>
    percent(
      `inflasi_${y}`,
      `7. Perkiraan inflasi akhir tahun ${y}`,
      `Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? (Akhir tahun ${y})`,
      2.6 + (y - 2025) * 0.1,
      { warnPP: 1.5, round: 0.1, vol: 0.2 },
      { star: true },
    ),
  ),
];

const SKALA = (naik, turun) => [
  `${naik} cukup banyak`,
  `Sedikit ${lower(naik)}`,
  'Sama',
  `Sedikit ${lower(turun)}`,
  `${turun} cukup banyak`,
];
const SK = [
  choice(
    'kegiatan_usaha',
    'B2. Kondisi kegiatan usaha 6 bulan mendatang',
    'Menurut perkiraan Bapak/Ibu, bagaimana kondisi kegiatan usaha di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini?',
    ['Semakin jauh membaik', 'Sedikit membaik', 'Sama', 'Sedikit memburuk', 'Semakin jauh memburuk'],
    true,
    { scale5: true },
  ),
  choice(
    'penghasilan',
    'B3. Penghasilan saat ini',
    'Bagaimana perubahan penghasilan Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu?',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true },
  ),
  choice(
    'eksp_penghasilan',
    'B4. Penghasilan 6 bulan mendatang',
    'Menurut perkiraan Bapak/Ibu, bagaimana perubahan penghasilan Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini?',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true, star: true },
  ),
  choice(
    'lapker',
    'B5. Lapangan kerja saat ini',
    'Bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu?',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true },
  ),
  choice(
    'eksp_lapker',
    'B6. Lapangan kerja 6 bulan mendatang',
    'Menurut perkiraan Bapak/Ibu, bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini?',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true, star: true },
  ),
  choice(
    'durable',
    'B7. Pengeluaran barang tahan lama',
    'Bagaimana pengeluaran Bapak/Ibu untuk konsumsi barang-barang tahan lama (seperti barang elektronik, furnitur, kendaraan, perhiasan) saat ini dibandingkan 6 bulan yang lalu?',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true },
  ),
  choice(
    'wisata',
    'B8. Pengeluaran wisata saat ini',
    'Bagaimana pengeluaran Bapak/Ibu untuk berwisata saat ini baik di dalam maupun di luar negeri, dibandingkan 3 bulan yang lalu? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll)',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true },
  ),
  choice(
    'eksp_wisata',
    'B9. Pengeluaran wisata 3 bulan mendatang',
    'Bagaimana perkiraan pengeluaran Bapak/Ibu untuk berwisata, baik di dalam maupun di luar negeri, pada 3 bulan yang akan datang dibandingkan saat ini? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll)',
    SKALA('Meningkat', 'Menurun'),
    true,
    { scale5: true, star: true },
  ),
  percent(
    'prop_konsumsi',
    'C5. Porsi penghasilan untuk konsumsi',
    'Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Konsumsi',
    68,
    { warnPP: 10, vol: 0 },
    { group: 'alokasi' },
  ),
  percent(
    'prop_cicilan',
    'C5. Porsi penghasilan untuk cicilan',
    'Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Pembayaran cicilan/pinjaman (pembayaran cicilan rumah, cicilan kendaraan, utang lainnya)',
    12,
    { warnPP: 10, vol: 0 },
    { group: 'alokasi' },
  ),
  percent(
    'prop_tabungan',
    'C5. Porsi penghasilan untuk tabungan',
    'Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Tabungan (sisa pendapatan yang tidak habis dikonsumsi)',
    20,
    { warnPP: 10, vol: 0 },
    { group: 'alokasi' },
  ),
];

const SKDU = [
  choice(
    'real_usaha',
    'II.1 Kondisi kegiatan usaha',
    'Kondisi kegiatan usaha secara umum (Triwulan I-2026 dibandingkan Triwulan IV-2025)',
    NAIK_TETAP_TURUN,
    true,
  ),
  choice(
    'nilai_jual',
    'III.2 Total nilai penjualan',
    'Total nilai penjualan/permintaan (Triwulan I-2026 dibandingkan Triwulan IV-2025)',
    NAIK_TETAP_TURUN,
    true,
  ),
  choice(
    'eksp_nilai_jual',
    'III.2 Perkiraan total nilai penjualan',
    'Total nilai penjualan/permintaan (Perkiraan Triwulan II-2026 dibandingkan Triwulan I-2026)',
    NAIK_TETAP_TURUN,
    true,
  ),
  choice(
    'real_harga',
    'III.3 Rata-rata harga jual produk',
    'Rata-rata harga jual produk (Triwulan I-2026 dibandingkan Triwulan IV-2025)',
    NAIK_TETAP_TURUN,
    true,
  ),
  percent(
    'inflasi_2026',
    'V.1 Perkiraan inflasi 2026',
    'Perkiraan Inflasi tahun 2026 (Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy))',
    2.6,
    { warnPP: 1.5, round: 0.1, vol: 0.2 },
  ),
  choice(
    'upah_tren',
    'VI.1 Perkembangan upah',
    'Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025?',
    NAIK_TETAP_TURUN,
    true,
  ),
  number(
    'upah_bawah',
    'VI.2a Upah level di bawah mandor',
    'Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor',
    5.6,
    'Rp juta/bulan',
    { warn: 0.1, alert: 0.25, round: 0.05, vol: 0.02 },
    { star: true },
  ),
  number(
    'upah_mandor',
    'VI.2b Upah level setingkat mandor',
    'Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor',
    8.2,
    'Rp juta/bulan',
    { warn: 0.1, alert: 0.25, round: 0.05, vol: 0.02 },
    { star: true },
  ),
  choice(
    'rencana_naik',
    'VI.2c Rencana kenaikan upah',
    'Rencana kenaikan upah/gaji semester II-2026?',
    ['Tidak Ada', 'Ada'],
    false,
    { star: true },
  ),
  percent(
    'rencana_naik_pct',
    'VI.2c Besaran rencana kenaikan (%)',
    'Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … %',
    5,
    { warnPP: 3, round: 0.5, vol: 0.5 },
    { star: true, showIf: showIf(['rencana_naik', [1]]) },
  ),
  percent(
    'margin',
    'VI.4 Margin keuntungan',
    'Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026?',
    14,
    { warnPP: 4, round: 0.5, vol: 1 },
    { star: true },
  ),
  percent(
    'margin_min',
    'VI.5 Margin keuntungan minimum',
    'Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026?',
    8,
    { warnPP: 4, round: 0.5, vol: 0.5 },
    { star: true },
  ),
];

const HARGA_RUMAH = { warn: 0.15, alert: 0.3, round: 1, vol: 0.006, extra: { up: 0.12, down: 0.01, confirm: true } };
const SHPR_PRIMER = [
  number(
    'harga_kecil',
    'Harga rata-rata tipe kecil',
    'Rata-rata harga per unit tipe kecil (LB s.d. 36 m²) yang terjual pada triwulan periode survei',
    450,
    'Rp juta/unit',
    HARGA_RUMAH,
    { composed: true },
  ),
  number(
    'harga_menengah',
    'Harga rata-rata tipe menengah',
    'Rata-rata harga per unit tipe menengah (LB >36 m² s.d. 70 m²) yang terjual pada triwulan periode survei',
    850,
    'Rp juta/unit',
    HARGA_RUMAH,
    { composed: true },
  ),
  number(
    'harga_besar',
    'Harga rata-rata tipe besar',
    'Rata-rata harga per unit tipe besar (LB >70 m²) yang terjual pada triwulan periode survei',
    1650,
    'Rp juta/unit',
    HARGA_RUMAH,
    { composed: true },
  ),
  number(
    'unit_terjual',
    'Jumlah unit terjual',
    'Jumlah unit yang terjual pada triwulan periode survei (semua tipe)',
    38,
    'unit',
    { warn: 0.15, alert: 0.3, round: 1, vol: 0.15, extra: { up: 1, down: 0.6 } },
    { composed: true },
  ),
  number(
    'unit_dibangun',
    'Jumlah unit dibangun',
    'Jumlah Unit Dibangun pada triwulan periode survei',
    55,
    'unit',
    { warn: 0.3, alert: 0.6, round: 1, vol: 0.1 },
    { composed: true },
  ),
  percent(
    'tunai_keras',
    'B.1 Pembiayaan konsumen: cash keras',
    'Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Cash Keras (%)',
    15,
    { warnPP: 10, vol: 0 },
    { group: 'bayar' },
  ),
  percent(
    'tunai_bertahap',
    'B.1 Pembiayaan konsumen: cash bertahap',
    'Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: Cash Bertahap (%)',
    25,
    { warnPP: 10, vol: 0 },
    { group: 'bayar' },
  ),
  percent(
    'kpr',
    'B.1 Pembiayaan konsumen: KPR',
    'Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: KPR (%)',
    60,
    { warnPP: 10, vol: 0 },
    { group: 'bayar' },
  ),
  choice(
    'kenaikan_harga',
    'A.1 Rata-rata kenaikan/penurunan harga',
    'Berapa persen rata-rata kenaikan/penurunan harga rumah selama triwulan laporan?',
    ['Turun', 'Tidak berubah', '1-3%', '>3-5%', '>5-8%', '>8-10%', '>10%'],
    true,
  ),
  choice(
    'prospek',
    'A.5a Prospek permintaan rumah',
    'Menurut Saudara, bagaimana prospek permintaan rumah pada triwulan yang akan datang?',
    ['Meningkat', 'Normal', 'Turun'],
    true,
  ),
  choice(
    'hambatan',
    'A.6 Faktor penghambat bisnis',
    'Sebutkan faktor utama yang menjadi penghambat bisnis perusahaan Saudara?',
    [
      'Suku Bunga KPR',
      'Uang Muka Rumah',
      'Perijinan/Birokrasi',
      'Kenaikan Harga Bahan Bangunan',
      'Pajak',
      'Keterbatasan Lahan',
      'Penambahan Infrastruktur',
      'Lainnya',
    ],
    false,
  ),
];

const HARGA_SEKUNDER = { warn: 0.04, alert: 0.08, round: 1, vol: 0.008, extra: { sticky: true, confirm: true } };
const SHPR_SEKUNDER = [
  text('tipe_rumah', 'Tipe rumah tinggal (LB/LT)', 'Tipe Rumah Tinggal (LB/LT)', true),
  number(
    'harga_penawaran',
    'Harga penawaran (asking price)',
    'Harga Penawaran/Asking Price',
    2350,
    'Rp juta',
    HARGA_SEKUNDER,
  ),
  {
    ...number('harga_transaksi', 'Harga rumah/transaksi', 'Harga Rumah/Transaksi', 2150, 'Rp juta', HARGA_SEKUNDER),
    from: 'harga_menengah',
  },
  number('harga_tanah', 'Harga jual tanah (kawasan)', 'Harga Jual Tanah (kawasan) per m²', 14, 'Rp juta/m²', {
    warn: 0.05,
    alert: 0.1,
    round: 0.1,
    vol: 0.01,
  }),
  number(
    'harga_bangunan',
    'Indikasi harga jual bangunan per m²',
    'Indikasi Harga Jual Bangunan Per-m2',
    4.5,
    'Rp juta/m²',
    { warn: 0.05, alert: 0.1, round: 0.1, vol: 0.01 },
  ),
  choice(
    'kecepatan',
    'Kecepatan penjualan',
    'Kecepatan Penjualan/Transaksi Rumah Tersebut di Atas',
    ['Sangat Cepat (< 3 bulan)', 'Cepat (3-6 bulan)', 'Sedang (6-9 bulan)', 'Lambat (> 9 bulan)'],
    true,
  ),
  choice(
    'konsumen',
    'Konsumen pembeli',
    'Konsumen Pembeli Rumah Tersebut di Atas',
    ['Pegawai/karyawan', 'Pensiunan', 'Pedagang', 'Pengusaha', 'Profesional Executive', 'Lainnya'],
    false,
  ),
  choice(
    'cara_beli',
    'Cara pembelian',
    'Cara Pembelian Rumah Oleh Konsumen Tersebut di Atas',
    ['Cash', 'Cash Bertahap', 'Kredit'],
    false,
  ),
  number(
    'eksp_harga_rumah',
    'Perkiraan harga rumah triwulan depan',
    'Harga Rumah (Transaksi), perkiraan satu triwulan ke depan',
    2180,
    'Rp juta',
    HARGA_SEKUNDER,
  ),
  percent(
    'naik_harga_rumah',
    'Perkiraan kenaikan harga rumah',
    'Perkiraan Kenaikan Harga Rumah Satu Triwulan Ke depan',
    1.5,
    { warnPP: 2, round: 0.5, vol: 0.5 },
  ),
  percent(
    'naik_harga_tanah',
    'Perkiraan kenaikan harga tanah',
    'Perkiraan Kenaikan Harga Tanah Satu Triwulan Ke depan',
    2,
    { warnPP: 2, round: 0.5, vol: 0.5 },
  ),
];

const SEWA = { warn: 0.05, alert: 0.1, round: 1, vol: 0.005, extra: { sticky: true, confirm: true } };
const PPKOM = [
  number(
    'luas_sewa',
    'Luasan leaseable (typical floor)',
    'Luasan Leaseable (Typical Floor), periode triwulan berjalan',
    42000,
    'm²',
    { warn: 0.02, alert: 0.1, round: 100, vol: 0 },
  ),
  number(
    'sewa',
    'Harga sewa per m² per bulan',
    'Harga Sewa per M² (Khusus Perkantoran Sewa, Harga Sewa per Bulan), Typical Floor',
    185,
    'Rp ribu/m²/bln',
    SEWA,
  ),
  number(
    'service_charge',
    'Service charge per m²',
    'Service Charge per unit (sudah termasuk biaya power, lighting, dan AC)',
    95,
    'Rp ribu/m²/bln',
    { ...SEWA, extra: { confirm: true } },
  ),
  percent('hunian', 'Tingkat hunian', 'Tingkat Hunian', 78, { warnPP: 5, vol: 1 }),
  choice(
    'termin',
    'Termin pembayaran sewa',
    'Termin Pembayaran Sewa (Khusus Perkantoran Sewa)',
    ['Bulanan', 'Kuartalan', 'Semesteran', 'Tahunan', '3 Tahun Sekali', 'Lebih dari 3 Tahun'],
    false,
  ),
  choice(
    'hunian_tren',
    'Tingkat hunian dibanding triwulan lalu',
    'Tingkat hunian dibandingkan triwulan sebelumnya',
    NAIK_TETAP_TURUN,
    true,
  ),
  choice(
    'sewa_tren',
    'Tarif sewa dibanding triwulan lalu',
    'Tarif sewa/harga jual dibandingkan triwulan sebelumnya',
    NAIK_TETAP_TURUN,
    true,
  ),
  choice(
    'penyebab_sewa',
    'Penyebab perubahan tarif sewa',
    'Penyebab kenaikan/penurunan tarif sewa/harga jual',
    [
      'Permintaan meningkat',
      'Tren harga di pasar naik',
      'Inflasi',
      'Kurs Rupiah melemah',
      'Tingginya biaya operasional',
      'Permintaan menurun',
      'Tren harga di pasar turun',
      'Persaingan pasar/kompetisi',
      'Pergeseran permintaan ke wilayah lain',
      'Lainnya',
    ],
    false,
  ),
  number(
    'eksp_sewa_nilai',
    'Perkiraan harga sewa triwulan depan',
    'Harga Sewa per M² (Harga Sewa per Bulan), perkiraan periode 1 triwulan ke depan',
    187,
    'Rp ribu/m²/bln',
    SEWA,
  ),
  choice(
    'eksp_hunian',
    'Perkiraan tingkat hunian triwulan depan',
    'Tingkat hunian, perkiraan periode 1 triwulan ke depan (dibandingkan triwulan berjalan)',
    NAIK_TETAP_TURUN,
    true,
  ),
  choice(
    'pertimbangan',
    'Pertimbangan tenant menyewa',
    'Pertimbangan tenant menyewa/membeli di gedung ini',
    [
      'Lokasi yang strategis',
      'Grup usaha yang sama berada pada perkantoran ini',
      'Gedung/perkantoran dimiliki oleh grup usaha/shareholders',
      'Menghindari kemacetan',
      'Banyak tenant besar yang bergabung di gedung/perkantoran ini',
      'Harga sewa/beli yang relatif murah',
      'Lainnya',
    ],
    false,
  ),
];

const SURVEYS = {
  pasar_harga: { 'pihps-trad': PIHPS_TRAD, 'pihps-pb': PIHPS_PB, 'pihps-pasokan': PIHPS_PASOKAN, sph: SPH },
  usaha_konsumen: { spe: SPE, sk: SK, skdu: SKDU },
  properti: { 'shpr-primer': SHPR_PRIMER, 'shpr-sekunder': SHPR_SEKUNDER, ppkom: PPKOM },
};

// PIHPS and SPH forms are tables without question sentences: the sentences above are composed.
for (const defs of [PIHPS_TRAD, PIHPS_PB, PIHPS_PASOKAN, SPH])
  for (const d of defs) if (d.key !== 'kategori') d.composed = true;

// ---------- Generation ----------

const NUMERIC = ['price', 'number', 'percent'];
const CHOICE = ['choice', 'scale5'];

/** A random walk ending near `end`, `n` periods long (oldest first). */
function walk(r, end, vol, step, n = 10) {
  const out = [end];
  for (let i = 1; i < n; i++) out.unshift(Math.max(step, roundTo(out[0] * (1 + (r() - 0.5) * 2 * vol), step)));
  return out.map(fix);
}
function choiceWalk(r, end, k, ordinal, n = 14) {
  if (!ordinal) return Array(n).fill(end);
  const out = [end];
  for (let i = 1; i < n; i++) {
    const move = r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0;
    out.unshift(Math.min(k - 1, Math.max(0, out[0] + move)));
  }
  return out;
}

/** Persona-level answers for SPE blocks, so skip logic paths are varied and consistent. */
function speAnswers(persona, questions, r) {
  const ans = {};
  const plan = {
    r1: [0, 1, 0, 0, 1],
    r2: [1, 0, 1, 0, 0],
    r3: [2, 2, 0, 1, 0],
    r4: [1, 1, 0, 0, 2],
    r5: [0, 0, 0, 0, 0],
  }[persona] ?? [0, 0, 0, 0, 0];
  const blocks = ['eksp_jual_3', 'eksp_jual_6', 'eksp_harga_3', 'eksp_harga_6', 'eksp_harga_12'];
  blocks.forEach((b, i) => {
    const a = plan[i];
    ans[b] = { choice: a };
    let dir = a;
    if (a === 1) {
      // "Tetap": r4 and r2 sometimes mean "meningkat sama dengan saat ini".
      const t = (persona === 'r4' && i === 0) || (persona === 'r2' && i === 2) ? 0 : 1;
      ans[`${b}_tetap`] = { choice: t };
      dir = t === 1 ? 1 : t;
    }
    if (dir === 0 || dir === 2) {
      const jual = b.startsWith('eksp_jual');
      ans[`${b}_pct`] = { amount: fix(roundTo(jual ? 3 + r() * 8 : 1.8 + r() * 2, 0.1)), unit: '%', period: null };
      const q = questions.find((x) => x.key === `${b}_${dir === 0 ? 'naik' : 'turun'}`);
      ans[`${b}_${dir === 0 ? 'naik' : 'turun'}`] = { choice: Math.floor(r() * (q.options.length - 1)) };
    }
  });
  return ans;
}

function build(cluster) {
  const oldInstruments = readJson(`instruments/${cluster}.json`);
  const personas = readJson(`personas/${cluster}.json`);
  const instruments = oldInstruments.map((ins) => {
    const defs = SURVEYS[cluster][ins.survey_key];
    if (!defs) return ins;
    const oldQ = Object.fromEntries(ins.questions.map((q) => [q.key, q]));
    const ps = personas.filter((p) => p.survey_key === ins.survey_key);
    const cur = ins.meta.current_label;
    const groups = [...new Set(defs.map((d) => d.group).filter(Boolean))];
    const questions = defs.map((d, i) => {
      // Idempotent: after the first run the old key no longer exists, so fall back to the question's own key.
      const old = oldQ[d.from ?? d.key] ?? oldQ[d.key];
      const prior = {};
      for (const p of ps) {
        const r = rng(`${ins.survey_key}/${p.key}/${d.key}/hist`);
        const kept = old?.prior_value?.[p.key];
        if (
          kept?.length &&
          (d.type === old.answer_type || (NUMERIC.includes(d.type) && NUMERIC.includes(old.answer_type)))
        ) {
          prior[p.key] = kept;
        } else if (NUMERIC.includes(d.type)) {
          const spread = 1 + ((hash(`${ins.survey_key}/${p.key}`) % 21) - 10) / 200;
          const step = d.validation.round ?? 1;
          prior[p.key] = walk(r, Math.max(step, roundTo(d.base * spread, step)), d.validation.vol || 0.01, step);
        } else if (CHOICE.includes(d.type)) {
          prior[p.key] = choiceWalk(
            r,
            Math.floor(r() * Math.min(d.options.length, 3)),
            d.options.length,
            d.validation.ordinal,
          );
        }
      }
      return {
        ord: i + 1,
        key: d.key,
        label: d.label,
        text_verbatim: d.text,
        answer_type: d.type,
        unit_options: d.unit?.units ?? (d.type === 'percent' ? ['%'] : []),
        options: d.options ?? [],
        reference_period: NUMERIC.includes(d.type) && d.type !== 'percent' ? cur : null,
        prior_value: prior,
        probe_hints: old?.probe_hints ?? {
          neutral: ['Boleh disebutkan angkanya?', 'Itu untuk periode yang mana?', 'Sama dengan periode kapan?'],
          avoid: [
            d.type === 'price'
              ? `Apakah harga ${lower(d.label)} masih sama dengan ${ins.meta.prev_label}?`
              : `Jawabannya sama dengan ${ins.meta.prev_label}, ya?`,
          ],
          note: null,
        },
        pitfalls: old?.pitfalls ?? [],
        unit_rule: d.unit?.rule ?? {},
        percent_group: d.group ?? null,
        skip_logic: d.showIf ?? null,
        blank_allowed: !!d.blank,
        validation: d.validation,
        ...(d.star ? { star: true } : {}),
        ...(d.composed ? { composed: true } : {}),
      };
    });
    // Last period of a percent group totals 100 as well (keputusan 3 Nov): the last member takes the remainder.
    for (const g of groups) {
      const members = questions.filter((q) => q.percent_group === g);
      for (const p of ps) {
        const hs = members.map((m) => m.prior_value[p.key]);
        if (hs.some((h) => !h?.length)) continue;
        const rest = hs.slice(0, -1).reduce((a, h) => a + h[h.length - 1], 0);
        const last = hs[hs.length - 1];
        last[last.length - 1] = fix(100 - rest);
      }
    }
    // Answer keys: keep old values for kept keys; new ones continue the persona's own history.
    for (const p of ps) {
      if (p.behavior?.reserve) continue;
      const oldKey = p.answer_key ?? {};
      const key = {};
      const r = rng(`${ins.survey_key}/${p.key}/key`);
      const spe = ins.survey_key === 'spe' ? speAnswers(p.key, questions, r) : {};
      // One planned anomaly for harder personas (difficulty 2: one, 3: two) on new numeric questions.
      const fresh = questions.filter((q) => NUMERIC.includes(q.answer_type) && !q.skip_logic && !q.percent_group);
      const anomalies = new Set(
        fresh
          .map((q) => q.key)
          .sort((a, b) => hash(`${p.key}/${a}`) - hash(`${p.key}/${b}`))
          .slice(0, Math.max(0, p.difficulty - 1)),
      );
      for (const q of questions) {
        const d = defs.find((x) => x.key === q.key);
        const kept = oldKey[d.from ?? q.key] ?? oldKey[q.key];
        if (q.key in spe) {
          key[q.key] = spe[q.key];
          continue;
        }
        if (q.skip_logic) {
          // Conditional questions outside SPE (SKDU rencana kenaikan): answer only when shown.
          const cond = q.skip_logic.any.some((c) => c.in.includes(key[c.q]?.choice));
          if (!cond) continue;
        }
        if (
          kept &&
          (q.answer_type === 'text' ? kept.text != null : true) &&
          !(CHOICE.includes(q.answer_type) && kept.choice == null)
        ) {
          key[q.key] = kept;
          continue;
        }
        const hist = q.prior_value[p.key] ?? [];
        const last = hist[hist.length - 1];
        if (q.answer_type === 'text') {
          if (q.key === 'tipe_rumah') key[q.key] = { text: `${100 + (hash(p.key) % 40)}/${130 + (hash(p.key) % 60)}` };
          continue;
        }
        if (CHOICE.includes(q.answer_type)) {
          key[q.key] = { choice: last ?? 0 };
          continue;
        }
        const step = q.validation.round ?? 1;
        let factor = 1 + (r() - 0.5) * (q.validation.vol || 0.01);
        if (anomalies.has(q.key)) factor = 1 + (r() < 0.5 ? -1 : 1) * Math.max((q.validation.alert ?? 0.2) * 0.9, 0.08);
        const amount =
          q.answer_type === 'percent'
            ? fix(roundTo(last * factor, step))
            : fix(Math.max(step, roundTo(last * factor, step)));
        key[q.key] = {
          amount,
          unit: q.unit_rule.std ?? q.unit_options[0],
          period: q.answer_type === 'percent' ? null : null,
        };
      }
      // Percent groups must total 100: the last member takes the remainder.
      for (const g of groups) {
        const members = questions.filter((q) => q.percent_group === g);
        const vals = members.map((m) => key[m.key]?.amount ?? 0);
        const last = members[members.length - 1];
        key[last.key] = { ...key[last.key], amount: fix(100 - vals.slice(0, -1).reduce((a, b) => a + b, 0)) };
      }
      p.answer_key = key;
    }
    return {
      ...ins,
      meta: { ...ins.meta, groups: ins.meta.groups?.filter((g) => groups.includes(g.id)) ?? [] },
      questions,
    };
  });
  writeJson(`instruments/${cluster}.json`, instruments);
  writeJson(`personas/${cluster}.json`, personas);
  for (const ins of instruments)
    console.log(
      `${ins.survey_key}: ${ins.questions.length} pertanyaan (${ins.questions.filter((q) => q.star).length} berbintang)`,
    );
}

for (const c of Object.keys(SURVEYS)) build(c);
