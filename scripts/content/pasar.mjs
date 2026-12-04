// PIHPS (Pasar Tradisional, Pedagang Besar, Data Pasokan) dan SPH: seluruh baris formulir di TOR BI.
// Pedagang hanya ditanya komoditas yang ia jual (keputusan 4 Des: semua kolom, baris sesuai persona).
// PIHPS: baris yang tidak dijual dicatat "Tidak tersedia". SPH (58 komoditas): pedagang lebih dulu menyebut
// komoditas yang dijual, lalu hanya baris itu yang ditanyakan.
import {
  choice,
  lower,
  multi,
  number,
  price,
  riauPerson,
  showIf,
  text,
  UNIT_KG,
  UNIT_KG_BUTIR,
  UNIT_KG_GROSIR,
  UNIT_LITER,
  UNIT_QTY,
  unitOf,
} from './lib.mjs';

const PASAR = [
  'Pasar Pusat Pekanbaru',
  'Pasar Cik Puan',
  'Pasar Sukaramai',
  'Pasar Senapelan',
  'Pasar Bundaran Dumai',
  'Pasar Kodim Pekanbaru',
];

// ---------- PIHPS ----------

/** The 21 rows of the PIHPS form (Lampiran I), in form order. */
const PIHPS_ROWS = [
  ['beras_medium', 'Beras kualitas medium I', 13500, 'stabil'],
  ['beras_medium2', 'Beras kualitas medium II', 13000, 'stabil'],
  ['beras_premium', 'Beras kualitas super I', 15500, 'stabil'],
  ['beras_super2', 'Beras kualitas super II', 15000, 'stabil'],
  ['beras_bawah1', 'Beras kualitas bawah I', 12000, 'stabil'],
  ['beras_bawah2', 'Beras kualitas bawah II', 11500, 'stabil'],
  ['daging_sapi1', 'Daging sapi kualitas 1 (has dalam)', 145000, 'daging'],
  ['daging_sapi2', 'Daging sapi kualitas 2 (has luar)', 135000, 'daging'],
  ['daging_ayam', 'Daging ayam ras segar tanpa jeroan', 34000, 'sedang'],
  ['telur', 'Telur ayam ras segar', 28000, 'sedang', UNIT_KG_BUTIR],
  ['bawang_merah', 'Bawang merah lokal ukuran sedang', 38000, 'sedang'],
  ['bawang_putih', 'Bawang putih bonggol ukuran sedang', 40000, 'sedang'],
  ['cabai_merah_besar', 'Cabai merah besar segar', 42000, 'gejolak'],
  ['cabai_merah', 'Cabai merah keriting segar', 46000, 'gejolak'],
  ['cabai_rawit_hijau', 'Cabai rawit hijau segar', 36000, 'gejolak'],
  ['cabai_rawit', 'Cabai rawit merah segar', 44000, 'gejolak'],
  ['minyak', 'Minyak goreng curah', 17000, 'stabil', UNIT_LITER],
  ['minyak_kemasan1', 'Minyak goreng kemasan bermerk 1', 20000, 'stabil', UNIT_LITER],
  ['minyak_kemasan2', 'Minyak goreng kemasan bermerk 2', 19000, 'stabil', UNIT_LITER],
  ['gula', 'Gula pasir lokal', 18000, 'stabil'],
  ['gula_premium', 'Gula pasir kualitas premium', 19500, 'stabil'],
];
const GROUPS = {
  beras: ['beras_medium', 'beras_medium2', 'beras_premium', 'beras_super2', 'beras_bawah1', 'beras_bawah2'],
  daging: ['daging_sapi1', 'daging_sapi2', 'daging_ayam', 'telur'],
  bumbu: ['bawang_merah', 'bawang_putih', 'cabai_merah_besar', 'cabai_merah', 'cabai_rawit_hijau', 'cabai_rawit'],
  sembako: ['minyak', 'minyak_kemasan1', 'minyak_kemasan2', 'gula', 'gula_premium'],
};

const identitasPasar = (who) => [
  text('nama_pasar', 'Nama pasar', 'Nama pasar', { section: 'Identitas' }),
  text('nama_pedagang', `Nama ${who}`, `Nama ${who}`),
  text('alamat', `Alamat ${who}`, `Alamat ${who} (los/kios/toko)`),
];

const PIHPS_TRAD = [
  ...identitasPasar('pedagang'),
  ...PIHPS_ROWS.map(([key, label, base, kind, unit]) =>
    price(key, label, `Berapa harga jual ${lower(label)} hari ini?`, base, kind, unit ?? UNIT_KG, { composed: true }),
  ),
];

const PIHPS_PB = [
  ...identitasPasar('pedagang besar'),
  choice(
    'kategori',
    'Kategori pedagang besar',
    'Kategori Pedagang Besar (pilih salah satu yang menggambarkan)',
    ['Pedagang campuran', 'Distributor', 'Subdistributor', 'Agen', 'Sub agen', 'Perkulakan', 'Eksportir', 'Importir'],
    false,
    { gen: (p) => p.kategori ?? 1 },
  ),
  ...PIHPS_ROWS.map(([key, label, base, kind, unit]) =>
    price(
      key,
      label,
      `Berapa harga jual grosir ${lower(label)} minggu ini?`,
      Math.round(base * 0.9),
      kind,
      unit === UNIT_LITER ? UNIT_LITER : key === 'telur' ? UNIT_KG : UNIT_KG_GROSIR,
      { composed: true },
    ),
  ),
];

const PASOKAN_ROWS = [
  ['pasokan_beras_bawah1', 'Beras kualitas bawah I', 300, 'beras'],
  ['pasokan_beras_bawah2', 'Beras kualitas bawah II', 260, 'beras'],
  ['pasokan_beras', 'Beras kualitas medium I', 1200, 'beras'],
  ['pasokan_beras_medium2', 'Beras kualitas medium II', 900, 'beras'],
  ['pasokan_beras_super1', 'Beras kualitas super I', 500, 'beras'],
  ['pasokan_beras_super2', 'Beras kualitas super II', 420, 'beras'],
  ['pasokan_daging_sapi', 'Daging sapi segar', 60, 'daging'],
  ['pasokan_daging_ayam', 'Daging ayam ras segar', 180, 'daging'],
  ['pasokan_telur', 'Telur ayam ras ukuran sedang', 220, 'daging'],
  ['pasokan_bawang', 'Bawang merah lokal', 200, 'bumbu'],
  ['pasokan_bawang_putih', 'Bawang putih ukuran sedang', 160, 'bumbu'],
  ['pasokan_cabai_merah_besar', 'Cabai merah besar segar', 90, 'bumbu'],
  ['pasokan_cabai_merah', 'Cabai merah keriting segar', 140, 'bumbu'],
  ['pasokan_cabai_rawit_hijau', 'Cabai rawit hijau segar', 70, 'bumbu'],
  ['pasokan_cabai_rawit', 'Cabai rawit merah segar', 90, 'bumbu'],
  ['pasokan_minyak1', 'Minyak goreng merk kemasan 1', 12, 'sembako', 'kl'],
  ['pasokan_minyak2', 'Minyak goreng merk kemasan 2', 9, 'sembako', 'kl'],
  ['pasokan_gula', 'Gula pasir lokal', 300, 'sembako'],
  ['pasokan_gula_premium', 'Gula pasir premium', 150, 'sembako'],
];
const PASOKAN_GROUP = Object.fromEntries(PASOKAN_ROWS.map(([k, , , g]) => [k, g]));
const PIHPS_PASOKAN = [
  ...identitasPasar('pedagang'),
  text('lokasi', 'Lokasi pedagang', 'Lokasi pedagang (gudang/toko)'),
  ...PASOKAN_ROWS.map(([key, label, base, , kl]) => ({
    ...number(
      key,
      label,
      `Berapa jumlah pasokan ${lower(label)} yang masuk ke toko Bapak/Ibu dari Kamis minggu lalu sampai Rabu kemarin?`,
      base,
      kl ? 'kiloliterq' : 'kuintalq',
      { warn: 0.25, alert: 0.5, round: kl ? 0.5 : 5, vol: 0.1 },
      { composed: true, blank: true },
    ),
    unit: kl
      ? { units: ['kiloliterq', 'literq'], rule: { std: 'kiloliterq', convert: { kiloliterq: 1, literq: 0.001 } } }
      : UNIT_QTY,
  })),
  text('penyebab_pasokan', 'Penyebab naik/turunnya pasokan', 'Apa penyebab utama naik/turunnya pasokan minggu ini?'),
];
for (const q of PIHPS_PASOKAN) if (q.type === 'number') q.validation.na = 'Tidak tersedia';

// ---------- PIHPS Produsen ----------

/** TOR PIHPS Produsen 2025 (KPw BI Riau), Lampiran 1. Bawang putih tidak dipantau di tingkat produsen (99% impor). */
const PRODUSEN_ROWS = PIHPS_ROWS.filter(([k]) => k !== 'bawang_putih');
const PRODUSEN_KIND = [
  'Penggilingan beras',
  'Peternak ayam petelur',
  'Petani cabai (anggota gapoktan)',
  'Rumah potong hewan ayam',
];
const PRODUSEN_MAKES = [
  GROUPS.beras,
  ['telur'],
  ['cabai_merah_besar', 'cabai_merah', 'cabai_rawit_hijau', 'cabai_rawit'],
  ['daging_ayam'],
];

const PIHPS_PRODUSEN = [
  text('nama_kota', 'Kota/kabupaten', 'Kota/kabupaten', { section: 'Identitas' }),
  text('nama_produsen', 'Nama produsen', 'Nama produsen (perusahaan, petani, atau gapoktan)'),
  text('alamat', 'Alamat produsen', 'Alamat produsen'),
  ...PRODUSEN_ROWS.map(([key, label, base, kind, unit]) =>
    price(
      key,
      label,
      `Berapa harga jual ${lower(label)} dari tempat produksi bulan ini?`,
      Math.round(base * 0.8),
      kind,
      unit === UNIT_LITER ? UNIT_LITER : UNIT_KG,
      { composed: true },
    ),
  ),
];

// ---------- SPH ----------

const u = (name) => (name === 'kg' ? UNIT_KG : name === 'liter' ? UNIT_LITER : unitOf(name));
/** [commodity group, key, quality, unit, base price, kind, recorded brand?] — formulir SPH, in TOR order. */
const SPH_ROWS = [
  ['Beras', 'beras_medium', 'Beras kualitas medium I', 'kg', 13600, 'stabil'],
  ['Beras', 'beras_medium2', 'Beras kualitas medium II', 'kg', 13100, 'stabil'],
  ['Beras', 'beras_super1', 'Beras kualitas super I', 'kg', 15600, 'stabil'],
  ['Beras', 'beras_super2', 'Beras kualitas super II', 'kg', 15100, 'stabil'],
  ['Beras', 'beras_bawah1', 'Beras kualitas bawah I', 'kg', 12100, 'stabil'],
  ['Beras', 'beras_bawah2', 'Beras kualitas bawah II', 'kg', 11600, 'stabil'],
  ['Minyak goreng', 'minyak', 'Minyak goreng curah', 'liter', 17500, 'stabil'],
  ['Minyak goreng', 'minyak_kemasan1', 'Minyak goreng kemasan bermerk 1', 'liter', 20500, 'stabil', true],
  ['Minyak goreng', 'minyak_kemasan2', 'Minyak goreng kemasan bermerk 2', 'liter', 19500, 'stabil', true],
  ['Mie kering instan', 'mie_instan1', 'Mie instan 1', 'bungkus', 3500, 'stabil', true],
  ['Mie kering instan', 'mie_instan2', 'Mie instan 2', 'bungkus', 3200, 'stabil', true],
  ['Susu bubuk', 'susu_bubuk1', 'Susu bubuk instan 1', 'pack', 52000, 'stabil', true],
  ['Susu bubuk', 'susu_bubuk2', 'Susu bubuk instan 2', 'pack', 48000, 'stabil', true],
  ['Daging sapi', 'daging_sapi', 'Daging sapi kualitas 1', 'kg', 140000, 'daging'],
  ['Daging sapi', 'daging_sapi2', 'Daging sapi kualitas 2', 'kg', 130000, 'daging'],
  ['Daging ayam ras', 'daging_ayam', 'Daging ayam ras segar', 'kg', 34500, 'sedang'],
  ['Telur ayam ras', 'telur', 'Telur ayam ras segar', 'kg', 28500, 'sedang'],
  ['Cabe merah', 'cabai_merah_besar', 'Cabe merah besar segar', 'kg', 42000, 'gejolak'],
  ['Cabe merah', 'cabai_merah', 'Cabe merah keriting segar', 'kg', 46000, 'gejolak'],
  ['Cabe rawit', 'cabai_rawit_hijau', 'Cabe rawit hijau segar', 'kg', 36000, 'gejolak'],
  ['Cabe rawit', 'cabai_rawit', 'Cabe rawit merah segar', 'kg', 44000, 'gejolak'],
  ['Bawang merah', 'bawang_merah', 'Bawang merah ukuran sedang', 'kg', 38500, 'sedang'],
  ['Bawang putih', 'bawang_putih', 'Bawang putih ukuran sedang', 'kg', 40500, 'sedang'],
  ['Tomat', 'tomat', 'Tomat segar', 'kg', 14000, 'gejolak'],
  ['Wortel', 'wortel', 'Wortel segar', 'kg', 15000, 'sedang'],
  ['Kentang', 'kentang', 'Kentang segar', 'kg', 18000, 'sedang'],
  ['Kacang panjang', 'kacang_panjang', 'Kacang panjang segar', 'kg', 12000, 'gejolak'],
  ['Kangkung', 'kangkung', 'Kangkung segar', 'kg', 10000, 'gejolak'],
  ['Bayam', 'bayam', 'Bayam segar', 'kg', 12000, 'gejolak'],
  ['Sawi hijau', 'sawi', 'Sawi hijau segar', 'kg', 12000, 'gejolak'],
  ['Tempe', 'tempe', 'Tempe kuning bersih', 'kg', 16000, 'stabil'],
  ['Tahu mentah', 'tahu_putih', 'Tahu mentah putih bersih', 'kg', 12000, 'stabil'],
  ['Tahu mentah', 'tahu_kuning', 'Tahu mentah kuning bersih', 'kg', 13000, 'stabil'],
  ['Kelapa', 'kelapa', 'Kelapa sedang siap parut', 'butir', 9000, 'sedang'],
  ['Jeruk', 'jeruk_lokal', 'Jeruk lokal', 'kg', 22000, 'sedang'],
  ['Jeruk', 'jeruk_impor', 'Jeruk impor', 'kg', 38000, 'sedang'],
  ['Ikan bandeng', 'ikan_bandeng', 'Ikan bandeng sedang segar', 'kg', 38000, 'sedang'],
  ['Ikan kembung/gembung', 'ikan_kembung', 'Ikan kembung sedang segar', 'kg', 42000, 'sedang'],
  ['Ikan mas', 'ikan_mas', 'Ikan mas sedang segar', 'kg', 40000, 'sedang'],
  ['Ikan tongkol', 'ikan_tongkol', 'Ikan tongkol sedang segar', 'kg', 36000, 'sedang'],
  ['Udang basah', 'udang', 'Udang basah sedang segar', 'kg', 85000, 'sedang'],
  ['Nasi', 'nasi_rames', 'Nasi rames', 'porsi', 18000, 'stabil'],
  ['Nasi', 'nasi_goreng', 'Nasi goreng biasa', 'porsi', 17000, 'stabil'],
  ['Nasi', 'nasi_goreng_spesial', 'Nasi goreng spesial', 'porsi', 25000, 'stabil'],
  ['Mie', 'mie_rebus', 'Mie rebus', 'porsi', 15000, 'stabil'],
  ['Mie', 'mie_bakso', 'Mie bakso', 'porsi', 17000, 'stabil'],
  ['Mie', 'mie_ayam', 'Mie ayam pangsit', 'porsi', 16000, 'stabil'],
  ['Ayam goreng', 'ayam_goreng_paha', 'Ayam goreng paha ukuran sedang', 'buah', 12000, 'stabil'],
  ['Ayam goreng', 'ayam_goreng_dada', 'Ayam goreng dada ukuran sedang', 'buah', 14000, 'stabil'],
  ['Gula pasir', 'gula', 'Gula pasir lokal', 'kg', 18100, 'stabil'],
  ['Gula pasir', 'gula_premium', 'Gula pasir kualitas premium', 'kg', 19600, 'stabil'],
  ['Emas perhiasan', 'emas22', 'Emas perhiasan 22 karat', 'gram', 1350000, 'sedang'],
  ['Emas perhiasan', 'emas24', 'Emas perhiasan 24 karat', 'gram', 1480000, 'sedang'],
  ['Roti manis', 'roti1', 'Roti manis 1', 'buah', 6000, 'stabil', true],
  ['Roti manis', 'roti2', 'Roti manis 2', 'buah', 5000, 'stabil', true],
  ['Kue basah', 'kue1', 'Kue basah 1', 'buah', 2500, 'stabil', true],
  ['Kue basah', 'kue2', 'Kue basah 2', 'buah', 2000, 'stabil', true],
  ['Air kemasan', 'air1', 'Air minum kemasan 1', 'botol', 4000, 'stabil', true],
  ['Air kemasan', 'air2', 'Air minum kemasan 2', 'botol', 3500, 'stabil', true],
  ['Sabun detergen bubuk', 'detergen1', 'Detergen 1', 'pack', 21000, 'stabil', true],
  ['Sabun detergen bubuk', 'detergen2', 'Detergen 2', 'pack', 18500, 'stabil', true],
  ['Shampo', 'shampo1', 'Shampo 1', 'botol', 26000, 'stabil', true],
  ['Shampo', 'shampo2', 'Shampo 2', 'botol', 23000, 'stabil', true],
  ['Popok bayi sekali pakai', 'popok1', 'Popok bayi 1', 'pack', 65000, 'stabil', true],
  ['Popok bayi sekali pakai', 'popok2', 'Popok bayi 2', 'pack', 58000, 'stabil', true],
  ['Kopi bubuk', 'kopi1', 'Kopi bubuk 1', 'pack', 15000, 'stabil', true],
  ['Kopi bubuk', 'kopi2', 'Kopi bubuk 2', 'pack', 13000, 'stabil', true],
  ['Pasta gigi', 'pasta_gigi1', 'Pasta gigi 1', 'buah', 14000, 'stabil', true],
  ['Pasta gigi', 'pasta_gigi2', 'Pasta gigi 2', 'buah', 12000, 'stabil', true],
  ['Sabun cair/cuci piring', 'sabun_piring1', 'Sabun piring 1', 'pack', 16000, 'stabil', true],
  ['Sabun cair/cuci piring', 'sabun_piring2', 'Sabun piring 2', 'pack', 14000, 'stabil', true],
  ['Pengharum cucian/pelembut', 'pelembut1', 'Pengharum cucian 1', 'pack', 18000, 'stabil', true],
  ['Pengharum cucian/pelembut', 'pelembut2', 'Pengharum cucian 2', 'pack', 16000, 'stabil', true],
  ['Sabun mandi cair', 'sabun_mandi1', 'Sabun mandi 1', 'botol', 24000, 'stabil', true],
  ['Sabun mandi cair', 'sabun_mandi2', 'Sabun mandi 2', 'botol', 21000, 'stabil', true],
  ['Biskuit', 'biskuit1', 'Biskuit 1', 'bungkus', 9000, 'stabil', true],
  ['Biskuit', 'biskuit2', 'Biskuit 2', 'bungkus', 8000, 'stabil', true],
  ['Pembalut wanita', 'pembalut1', 'Pembalut 1', 'pack', 12000, 'stabil', true],
  ['Pembalut wanita', 'pembalut2', 'Pembalut 2', 'pack', 10000, 'stabil', true],
  ['Pasir', 'pasir_beton', 'Pasir beton', 'm3', 280000, 'stabil'],
  ['Pasir', 'pasir_pasang', 'Pasir pasang', 'm3', 240000, 'stabil'],
  ['Batu bata/batu tela', 'batu_bata', 'Batu bata ukuran sedang', 'biji', 900, 'stabil'],
  ['Besi beton', 'besi12', 'Besi beton ukuran 12 mm', 'batang', 110000, 'stabil'],
  ['Besi beton', 'besi8', 'Besi beton ukuran 8 mm', 'batang', 48000, 'stabil'],
  ['Semen', 'semen', 'Semen lokal', 'sak', 68000, 'stabil', true],
  ['Cat tembok', 'cat_interior', 'Cat tembok kualitas interior', 'kaleng', 145000, 'stabil', true],
  ['Cat tembok', 'cat_eksterior', 'Cat tembok kualitas eksterior', 'kaleng', 210000, 'stabil', true],
  ['Angkutan antar kota', 'akap1', 'Angkutan antar kota trayek 1', 'tiket', 120000, 'stabil'],
  ['Angkutan antar kota', 'akap2', 'Angkutan antar kota trayek 2', 'tiket', 90000, 'stabil'],
  ['Angkutan antar kota', 'akap3', 'Angkutan antar kota trayek 3', 'tiket', 150000, 'stabil'],
  ['Angkutan antar kota', 'akap4', 'Angkutan antar kota trayek 4', 'tiket', 80000, 'stabil'],
  ['Angkutan antar kota', 'akap5', 'Angkutan antar kota trayek 5', 'tiket', 200000, 'stabil'],
  ['Bahan bakar rumah tangga', 'minyak_tanah', 'Minyak tanah', 'liter', 14000, 'stabil'],
  ['Bahan bakar rumah tangga', 'elpiji_12kg', 'Gas elpiji ukuran 12 kg', 'tabung', 215000, 'stabil'],
  ['Bahan bakar rumah tangga', 'elpiji_3kg', 'Gas elpiji ukuran 3 kg', 'tabung', 22000, 'stabil'],
  ['Rokok kretek', 'kretek1', 'Rokok kretek 1', 'bungkus', 24000, 'stabil', true],
  ['Rokok kretek', 'kretek2', 'Rokok kretek 2', 'bungkus', 21000, 'stabil', true],
  ['Rokok kretek filter', 'kretek_filter1', 'Rokok kretek filter 1', 'bungkus', 32000, 'stabil', true],
  ['Rokok kretek filter', 'kretek_filter2', 'Rokok kretek filter 2', 'bungkus', 29000, 'stabil', true],
  ['Bensin', 'pertamax', 'Bensin Pertamax', 'liter', 12500, 'stabil'],
  ['Bensin', 'pertalite', 'Bensin Pertalite', 'liter', 10000, 'stabil'],
  ['Tarip air minum PAM', 'pam_a3_besar', 'Tarif air PAM rumah tangga Gol. A.III (>20 m³)', 'm3air', 9500, 'stabil'],
  ['Tarip air minum PAM', 'pam_a3_sedang', 'Tarif air PAM rumah tangga Gol. A.III (11-20 m³)', 'm3air', 7500, 'stabil'],
  ['Angkutan dalam kota', 'akdk1', 'Angkutan dalam kota trayek 1', 'tiket', 5000, 'stabil'],
  ['Angkutan dalam kota', 'akdk2', 'Angkutan dalam kota trayek 2', 'tiket', 5000, 'stabil'],
  ['Angkutan dalam kota', 'akdk3', 'Angkutan dalam kota trayek 3', 'tiket', 6000, 'stabil'],
  ['Angkutan dalam kota', 'akdk4', 'Angkutan dalam kota trayek 4', 'tiket', 6000, 'stabil'],
  ['Angkutan dalam kota', 'akdk5', 'Angkutan dalam kota trayek 5', 'tiket', 7000, 'stabil'],
  ['Angkutan udara', 'udara1', 'Angkutan udara rute 1', 'tiket', 1250000, 'sedang'],
  ['Angkutan udara', 'udara2', 'Angkutan udara rute 2', 'tiket', 950000, 'sedang'],
  ['Angkutan udara', 'udara3', 'Angkutan udara rute 3', 'tiket', 1100000, 'sedang'],
  ['Angkutan udara', 'udara4', 'Angkutan udara rute 4', 'tiket', 1600000, 'sedang'],
  ['Angkutan udara', 'udara5', 'Angkutan udara rute 5', 'tiket', 850000, 'sedang'],
  ['Angkutan udara', 'udara6', 'Angkutan udara rute 6', 'tiket', 2100000, 'sedang'],
];
const SPH_GROUPS = [...new Set(SPH_ROWS.map((r) => r[0]))];

const SPH = [
  ...identitasPasar('pedagang/penyedia'),
  multi(
    'komoditas',
    'Komoditas yang dijual',
    'Komoditas apa saja yang Bapak/Ibu jual atau sediakan? (jawaban boleh lebih dari 1; hanya komoditas ini yang ditanyakan harganya)',
    SPH_GROUPS,
    { composed: true, gen: (p) => p.sphGroups.map((g) => SPH_GROUPS.indexOf(g)) },
  ),
  ...SPH_ROWS.flatMap(([group, key, label, unit, base, kind, brand]) => {
    const when = showIf(['komoditas', [SPH_GROUPS.indexOf(group)]]);
    const q = price(key, label, `Berapa harga jual ${lower(label)} saat ini?`, base, kind, u(unit), {
      composed: true,
      showIf: when,
    });
    return brand
      ? [
          text(`${key}_merk`, `${label}: merek`, `Merek ${lower(label)} yang dicatat`, {
            showIf: when,
            composed: true,
          }),
          q,
        ]
      : [q];
  }),
];

// ---------- Persona ----------

const SIKAP = [
  'ramai pembeli, menjawab sambil melayani',
  'santai dan senang bercerita tentang pasokan',
  'curiga pada petugas, menjawab singkat',
  'teliti, membuka buku catatan harga',
];
const CHANNEL = ['face_to_face', 'face_to_face', 'face_to_face', 'phone'];

function pasarPersonas(sk, kind, sells, extra = () => ({})) {
  return [0, 1, 2, 3].map((i) => {
    const pk = `r${i + 1}`;
    const o = riauPerson(`${sk}/${pk}`);
    const pasar = PASAR[(i + sk.length) % PASAR.length];
    const groups = sells[i];
    const own = new Set(groups.flatMap((g) => GROUPS[g] ?? []));
    return {
      key: pk,
      name: o.panggilan,
      profile: `${kind} ${groups.join(', ')} di ${pasar}; ${SIKAP[i]}`,
      channel: CHANNEL[i],
      difficulty: [2, 1, 3, 2][i],
      scenario: { real: [0, 1, 2, 1][i], eksp: 1 },
      anomalies: i === 2 ? ['cabai_merah', 'pasokan_cabai_merah'] : [],
      identity: {
        nama_pasar: pasar,
        nama_pedagang: o.nama,
        alamat: `Los ${String.fromCharCode(65 + i)}-${10 + i * 7}, ${pasar}`,
        lokasi: o.alamat,
      },
      answers: Object.fromEntries(
        sk === 'pihps-pasokan'
          ? PASOKAN_ROWS.filter(([k]) => !groups.includes(PASOKAN_GROUP[k])).map(([k]) => [k, { na: true }])
          : PIHPS_ROWS.filter(([k]) => !own.has(k)).map(([k]) => [k, { na: true }]),
      ),
      ...extra(i),
    };
  });
}

const SELLS = [
  ['bumbu', 'daging'],
  ['beras', 'sembako'],
  ['bumbu', 'sembako'],
  ['beras', 'daging', 'sembako'],
];

const SPH_SELLS = [
  [
    'Cabe merah',
    'Cabe rawit',
    'Bawang merah',
    'Bawang putih',
    'Tomat',
    'Wortel',
    'Kentang',
    'Kacang panjang',
    'Kangkung',
    'Bayam',
    'Sawi hijau',
  ],
  [
    'Beras',
    'Minyak goreng',
    'Mie kering instan',
    'Susu bubuk',
    'Gula pasir',
    'Telur ayam ras',
    'Kopi bubuk',
    'Sabun detergen bubuk',
    'Rokok kretek',
    'Rokok kretek filter',
    'Air kemasan',
    'Biskuit',
  ],
  [
    'Daging sapi',
    'Daging ayam ras',
    'Ikan bandeng',
    'Ikan kembung/gembung',
    'Ikan mas',
    'Ikan tongkol',
    'Udang basah',
    'Tempe',
    'Tahu mentah',
    'Kelapa',
  ],
  ['Pasir', 'Batu bata/batu tela', 'Besi beton', 'Semen', 'Cat tembok', 'Bahan bakar rumah tangga'],
];
const SPH_KIND = ['Pedagang sayur dan bumbu', 'Pemilik toko kelontong', 'Pedagang lauk segar', 'Pemilik toko bangunan'];

const MERK = [
  'Bimoli',
  'Sania',
  'Indomie',
  'Sarimi',
  'Dancow',
  'SGM',
  'Kapal Api',
  'ABC',
  'Rinso',
  'So Klin',
  'Gudang Garam',
  'Sampoerna',
  'Aqua',
  'Le Minerale',
  'Roma',
  'Khong Guan',
  'Semen Padang',
  'Avian',
];

export const PASAR_SURVEYS = [
  {
    survey_key: 'pihps-trad',
    title: 'PIHPS Pasar Tradisional',
    questions: PIHPS_TRAD,
    personas: pasarPersonas('pihps-trad', 'Pedagang eceran', SELLS),
  },
  {
    survey_key: 'pihps-pb',
    title: 'PIHPS Pedagang Besar',
    questions: PIHPS_PB,
    personas: pasarPersonas('pihps-pb', 'Pedagang besar', SELLS, (i) => ({ kategori: [1, 3, 0, 2][i] })),
  },
  {
    survey_key: 'pihps-pasokan',
    title: 'PIHPS Data Pasokan',
    questions: PIHPS_PASOKAN,
    personas: pasarPersonas('pihps-pasokan', 'Distributor', SELLS),
  },
  {
    survey_key: 'pihps-produsen',
    title: 'PIHPS Harga Produsen',
    meta: {
      group: 'PIHPS',
      freq: 'Bulanan',
      period: 'November 2026',
      prev_label: 'bulan lalu',
      current_label: 'bulan ini',
      periods: ['bulan ini', 'bulan lalu'],
      respondent_type: 'Produsen: penggilingan beras, petani/gapoktan, peternak, rumah potong hewan, atau pabrik',
      objective:
        'Memperoleh harga jual di tingkat produsen (sudah termasuk pajak) pada tanggal 15-20 bulan ini untuk melengkapi harga eceran dan pedagang besar PIHPS.',
      reasons: [
        'Panen raya atau produksi melimpah',
        'Gagal panen, cuaca, atau penyakit ternak',
        'Biaya produksi (pakan, pupuk, BBM) berubah',
        'Permintaan dari pedagang meningkat',
        'Kualitas atau varian berbeda dari biasanya',
        'Responden salah sebut, sudah dikoreksi',
        'Lainnya (tulis di catatan)',
      ],
      pitfalls: [
        'Harga jual produsen, bukan harga eceran di pasar',
        'Beras hasil penggilingan, bukan gabah (GKG)',
        'Komoditas yang tidak diproduksi diisi "tidak tersedia", bukan diganti komoditas lain',
      ],
      risks: [
        'Harga disebut per karung atau per peti',
        'Harga beda menurut pembeli (tengkulak atau pabrik)',
        'Produksi musiman',
      ],
      checklist: [['Enumerator', 'Memastikan harga yang dicatat adalah harga jual produsen yang sudah termasuk pajak']],
      groups: [],
      panel: true,
      reason_any_change: false,
    },
    questions: PIHPS_PRODUSEN,
    personas: [0, 1, 2, 3].map((i) => {
      const pk = `r${i + 1}`;
      const o = riauPerson(`pihps-produsen/${pk}`);
      const kota = ['Kampar', 'Siak', 'Pekanbaru', 'Dumai'][i];
      const own = new Set(PRODUSEN_MAKES[i]);
      return {
        key: pk,
        name: o.panggilan,
        profile: `${PRODUSEN_KIND[i]} di ${kota}; ${SIKAP[i]}`,
        channel: CHANNEL[i],
        difficulty: [2, 1, 3, 2][i],
        scenario: { real: [0, 1, 2, 1][i], eksp: 1 },
        anomalies: i === 2 ? ['cabai_merah'] : [],
        identity: { nama_kota: kota, nama_produsen: o.nama, alamat: o.alamat },
        answers: Object.fromEntries(PRODUSEN_ROWS.filter(([k]) => !own.has(k)).map(([k]) => [k, { na: true }])),
      };
    }),
  },
  {
    survey_key: 'sph',
    title: 'Survei Pemantauan Harga',
    questions: SPH,
    personas: [0, 1, 2, 3].map((i) => {
      const pk = `r${i + 1}`;
      const o = riauPerson(`sph/${pk}`);
      const pasar = PASAR[(i + 2) % PASAR.length];
      const brands = Object.fromEntries(
        SPH_ROWS.filter((r) => r[6]).map(([, key], j) => [`${key}_merk`, MERK[(j + i) % MERK.length]]),
      );
      return {
        key: pk,
        name: o.panggilan,
        profile: `${SPH_KIND[i]} di ${pasar}; ${SIKAP[i]}`,
        channel: CHANNEL[i],
        difficulty: [2, 1, 3, 2][i],
        scenario: { real: [0, 1, 2, 1][i], eksp: 1 },
        sphGroups: SPH_SELLS[i],
        identity: { nama_pasar: pasar, nama_pedagang: o.nama, alamat: `Kios ${10 + i * 3}, ${pasar}`, ...brands },
      };
    }),
  },
];
