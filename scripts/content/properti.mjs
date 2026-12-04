// SHPR Primer dan PPKom (7 jenis properti): seluruh pertanyaan kuesioner 2026. SHPR Sekunder tidak dipakai
// (tidak ada di Riau, keputusan 4 Des). Tabel berbaris banyak: hanya baris yang dimiliki persona (tipe unit,
// tipe kamar, lantai) yang ditanyakan; sisanya dilewati lewat pertanyaan pembuka.
// SHPR bagian V ("diisi sendiri oleh petugas survei") bukan pertanyaan ke responden, jadi tidak dimasukkan.
import { choice, multi, NAIK_TETAP_TURUN, number, percent, riauPerson, showIf, text } from './lib.mjs';

const NOW = 'triwulan berjalan';
const NEXT = 'perkiraan 1 triwulan ke depan';
const yearQ = (key, label, base) =>
  number(
    key,
    label,
    label,
    base,
    'tahun',
    { round: 1, min: 1970, max: 2030, warn: 0.01, alert: 0.02, vol: 0 },
    { noPeriod: true, noHistory: true, gen: (p, r) => base - Math.floor(r() * 8) },
  );

// ---------- SHPR Primer ----------

const HARGA_RUMAH = { warn: 0.15, alert: 0.3, round: 1, vol: 0.006, extra: { up: 0.12, down: 0.01, confirm: true } };
const UNIT = { warn: 0.4, alert: 0.8, round: 1, vol: 0.15 };
const SLOTS = [1, 2, 3];

function shprSlot(n) {
  const when = n === 1 ? undefined : showIf(['jumlah_tipe', n === 2 ? [1, 2] : [2]]);
  const s = (k) => `t${n}_${k}`;
  const lbl = (x) => `Tipe ${n}: ${x}`;
  const o = { composed: true, ...(when ? { showIf: when } : {}) };
  const g = (k) => ({ ...o, gen: (p) => p.slots[n - 1][k] });
  return [
    text(
      s('proyek'),
      lbl('nama proyek'),
      `Rincian perkembangan harga dan penjualan properti, baris ${n}: Nama Proyek`,
      { ...o, section: n === 1 ? 'Rincian per tipe unit' : undefined },
    ),
    text(
      s('tipe'),
      lbl('tipe unit/cluster'),
      `Tipe Unit/Cluster (nama tipe unit pada suatu proyek, seperti alamanda, emerald, dll.; tipe kecil LB s.d. 36 m², menengah >36 s.d. 70 m², besar >70 m²)`,
      o,
    ),
    number(
      s('lb'),
      lbl('luas bangunan (m²)'),
      'Luas Bangunan per unit (m²)',
      45,
      'm²',
      { round: 1, warn: 0.05, alert: 0.2, vol: 0 },
      g('lb'),
    ),
    number(
      s('lt'),
      lbl('luas tanah (m²)'),
      'Luas Tanah per unit (m²)',
      105,
      'm²',
      { round: 1, warn: 0.05, alert: 0.2, vol: 0 },
      g('lt'),
    ),
    number(
      s('kt'),
      lbl('jumlah kamar tidur'),
      'Jumlah Kamar Tidur',
      2,
      'kamar',
      { round: 1, warn: 0.5, alert: 1, vol: 0 },
      g('kt'),
    ),
    number(
      s('km'),
      lbl('jumlah kamar mandi'),
      'Jumlah Kamar Mandi',
      1,
      'kamar',
      { round: 1, warn: 0.5, alert: 1, vol: 0 },
      g('km'),
    ),
    number(
      s('harga_tanah'),
      lbl('harga tanah per m²'),
      'Perkembangan triwulan periode survei: Harga Tanah (per m²), Rp ribu',
      1200,
      'Rp ribu/m²',
      HARGA_RUMAH,
      g('tanah'),
    ),
    number(s('dibangun'), lbl('jumlah unit dibangun'), 'Jumlah Unit Dibangun', 40, 'unit', UNIT, g('dibangun')),
    number(
      s('tunai_unit'),
      lbl('terjual tunai (unit)'),
      'Penjualan properti per jenis pembayaran: Tunai, jumlah unit terjual (untuk tipe yang sama pada triwulan periode survei)',
      2,
      'unit',
      UNIT,
      g('tunai'),
    ),
    number(
      s('tunai_harga'),
      lbl('harga rata-rata tunai'),
      'Tunai: rata-rata harga per unit (Rp juta)',
      420,
      'Rp juta/unit',
      HARGA_RUMAH,
      g('harga'),
    ),
    number(
      s('bertahap_unit'),
      lbl('terjual tunai bertahap (unit)'),
      'Tunai Bertahap: jumlah unit terjual',
      3,
      'unit',
      UNIT,
      g('bertahap'),
    ),
    number(
      s('bertahap_harga'),
      lbl('harga rata-rata tunai bertahap'),
      'Tunai Bertahap: rata-rata harga per unit (Rp juta)',
      430,
      'Rp juta/unit',
      HARGA_RUMAH,
      g('harga2'),
    ),
    number(s('kpr_unit'), lbl('terjual KPR (unit)'), 'KPR: jumlah unit terjual', 8, 'unit', UNIT, g('kpr')),
    number(
      s('kpr_harga'),
      lbl('harga rata-rata KPR'),
      'KPR: rata-rata harga per unit (Rp juta)',
      440,
      'Rp juta/unit',
      HARGA_RUMAH,
      g('harga3'),
    ),
    text(
      s('keterangan'),
      lbl('keterangan perkembangan'),
      'Keterangan perkembangan: penyebab kenaikan harga maupun kondisi penjualan tertentu, termasuk apabila ada kenaikan harga penjualan unit rumah yang melebihi batas kewajaran',
      { ...o, required: false },
    ),
    number(
      s('presales'),
      lbl('penjualan presales/indent (unit)'),
      'Penjualan berdasarkan ketersediaan unit: Presales (Indent), jumlah unit (jumlah penjualan harus sama dengan gabungan jumlah unit per jenis pembayaran)',
      9,
      'unit',
      UNIT,
      g('presales'),
    ),
    number(
      s('ready'),
      lbl('penjualan ready stock (unit)'),
      'Penjualan berdasarkan ketersediaan unit: Ready Stock, jumlah unit',
      4,
      'unit',
      UNIT,
      g('ready'),
    ),
    number(
      s('serah_terima'),
      lbl('jangka waktu serah terima (bulan)'),
      'Rata-rata jangka waktu serah terima (dalam berapa bulan): rata-rata waktu yang dibutuhkan pengembang untuk melakukan serah terima kepada pembeli untuk seluruh unit yang terjual',
      12,
      'bulan',
      { round: 1, warn: 0.3, alert: 0.6, vol: 0.05 },
      o,
    ),
    number(
      s('batal_tunai'),
      lbl('pembatalan tunai (unit)'),
      'Pembatalan penjualan properti per jenis pembayaran: Tunai, jumlah unit batal terjual',
      0,
      'unit',
      UNIT,
      g('batal0'),
    ),
    number(
      s('batal_bertahap'),
      lbl('pembatalan tunai bertahap (unit)'),
      'Pembatalan penjualan: Tunai Bertahap, jumlah unit',
      0,
      'unit',
      UNIT,
      g('batal0'),
    ),
    number(
      s('batal_kpr'),
      lbl('pembatalan KPR (unit)'),
      'Pembatalan penjualan: KPR, jumlah unit',
      1,
      'unit',
      UNIT,
      g('batalKpr'),
    ),
    number(
      s('eksp_harga_tanah'),
      lbl('perkiraan harga tanah per m²'),
      'Perkiraan triwulan berikutnya: Harga Tanah (per m²), Rp ribu',
      1220,
      'Rp ribu/m²',
      HARGA_RUMAH,
      g('tanahEksp'),
    ),
    number(
      s('eksp_terjual'),
      lbl('perkiraan jumlah unit terjual'),
      'Perkiraan triwulan berikutnya: Jumlah Unit Terjual, total (Tunai + Tunai Bertahap + KPR)',
      14,
      'unit',
      UNIT,
      g('terjualEksp'),
    ),
    number(
      s('eksp_tunai'),
      lbl('perkiraan harga tunai'),
      'Perkiraan harga properti per jenis pembayaran: Tunai, rata-rata harga per unit (Rp juta)',
      430,
      'Rp juta/unit',
      HARGA_RUMAH,
      g('hargaEksp'),
    ),
    number(
      s('eksp_bertahap'),
      lbl('perkiraan harga tunai bertahap'),
      'Perkiraan harga: Tunai Bertahap, rata-rata harga per unit (Rp juta)',
      440,
      'Rp juta/unit',
      HARGA_RUMAH,
      g('hargaEksp2'),
    ),
    number(
      s('eksp_kpr'),
      lbl('perkiraan harga KPR'),
      'Perkiraan harga: KPR, rata-rata harga per unit (Rp juta)',
      450,
      'Rp juta/unit',
      HARGA_RUMAH,
      g('hargaEksp3'),
    ),
    text(
      s('eksp_keterangan'),
      lbl('keterangan perkiraan'),
      'Keterangan perkiraan: penyebab perkiraan kenaikan harga maupun kondisi penjualan tertentu',
      { ...o, required: false },
    ),
  ];
}

const NAIK_RUMAH = [
  'Kenaikan Bahan Bakar Minyak',
  'Kenaikan Bahan Bangunan',
  'Kenaikan Upah Pekerja',
  'Biaya Perizinan Mahal',
  'Penambahan Fasum/Fasos Perumahan',
  'Lainnya, sebutkan',
];
const TURUN_RUMAH = [
  'Tidak terjadi penurunan harga',
  'Penurunan Harga Bahan Bakar Minyak',
  'Penurunan Harga Bahan Bangunan',
  'Penurunan Upah Pekerja',
  'Biaya Perizinan',
  'Lainnya, sebutkan',
];
const TIPE3 = ['Tipe kecil', 'Tipe menengah', 'Tipe besar'];

const SHPR = [
  text('nama', 'I.1 Nama perusahaan', 'Nama Perusahaan', { section: 'I. Informasi Umum Responden' }),
  text('alamat', 'I.2 Alamat perusahaan', 'Alamat Perusahaan (dan kode pos)'),
  percent(
    'modal_asing',
    'I.3 Status perusahaan: modal asing (%)',
    'Status Perusahaan (berdasarkan kepemilikan modal/saham): modal asing (%)',
    0,
    { vol: 0 },
    { gen: () => 0 },
  ),
  yearQ('tahun_berdiri', 'I.4 Tahun berdiri', 2008),
  text('pejabat', 'I.5 Nama pejabat penanggung jawab', 'Nama Pejabat Penanggung Jawab (minimal setingkat Manager)'),
  text('jabatan', 'I.6 Jabatan pejabat penanggung jawab', 'Jabatan Pejabat Penanggung Jawab'),
  text('email_pejabat', 'I.7 Email pejabat penanggung jawab', 'Email Pejabat Penanggung Jawab'),
  text('pic', 'I.8 Nama PIC', 'Nama PIC (korespondensi)'),
  text('jabatan_pic', 'I.9 Jabatan PIC', 'Jabatan PIC (korespondensi)'),
  text('email_pic', 'I.10 Email PIC', 'Email PIC (korespondensi)'),
  text('telepon', 'I.11 Nomor telepon', 'Nomor Telepon'),
  text('faks', 'I.12 Nomor faksimili', 'Nomor Faksimili', { required: false }),
  number(
    'penjualan',
    'I.13 Total nilai penjualan tahun lalu',
    'Total Nilai Penjualan Tahun 2025 (Rp juta)',
    38000,
    'Rp juta',
    { round: 10, warn: 0.2, alert: 0.5, vol: 0.05 },
    { noPeriod: true },
  ),
  choice(
    'jumlah_tipe',
    'Jumlah tipe unit yang dijual',
    'Ada berapa tipe unit/cluster yang dijual pada triwulan ini? (menentukan jumlah baris rincian)',
    ['1 tipe', '2 tipe', '3 tipe'],
    false,
    { composed: true, gen: (p) => p.slots.length - 1, panel: false },
  ),
  ...SLOTS.flatMap(shprSlot),
  choice(
    'rata_kenaikan',
    'IV.A1 Rata-rata kenaikan/penurunan harga',
    'Berapa persen rata-rata kenaikan/penurunan harga rumah selama triwulan laporan?',
    ['1-3%', '>3-5%', '>5-8%', '>8-10%', '>10%, sebutkan'],
    true,
    { gen: (p) => p.rataKenaikan, section: 'IV. Informasi Tambahan' },
  ),
  multi(
    'naik_real',
    'IV.A2a Faktor kenaikan harga (realisasi)',
    'a. Sebutkan faktor-faktor penyebab kenaikan harga: Realisasi Triwulan Laporan',
    NAIK_RUMAH,
  ),
  multi(
    'naik_eksp',
    'IV.A2a Faktor kenaikan harga (perkiraan)',
    'a. Sebutkan faktor-faktor penyebab kenaikan harga: Perkiraan Triwulan Berikutnya',
    NAIK_RUMAH,
  ),
  multi(
    'turun_real',
    'IV.A2b Faktor penurunan harga (realisasi)',
    'b. Jika terjadi penurunan, sebutkan faktor-faktor penyebab penurunan harga: Realisasi Triwulan Laporan',
    TURUN_RUMAH,
    { gen: () => [0] },
  ),
  multi(
    'turun_eksp',
    'IV.A2b Faktor penurunan harga (perkiraan)',
    'b. Jika terjadi penurunan, sebutkan faktor-faktor penyebab penurunan harga: Perkiraan Triwulan Berikutnya',
    TURUN_RUMAH,
    { gen: () => [0] },
  ),
  percent(
    'bahan_impor',
    'IV.A3 Penggunaan bahan impor (%)',
    'Berapa persentase penggunaan bahan impor pada pembangunan properti Saudara?',
    8,
    { warnPP: 5, vol: 1 },
  ),
  text(
    'jenis_impor',
    'IV.A3 Jenis bahan impor terbesar',
    'Sebutkan jenis bahan impor terbesar yang digunakan oleh Saudara (maksimal 5 jenis)',
    { sample: () => 'Keramik, kloset, besi baja ringan' },
  ),
  choice(
    'sumbangan_impor',
    'IV.A4 Sumbangan kenaikan harga impor',
    'Berapa rata-rata sumbangan kenaikan harga barang impor terhadap harga jual rumah?',
    ['< 5%', '5% - 10%', '>10% - 15%', '> 15%, sebutkan'],
    true,
    { gen: 0 },
  ),
  choice(
    'prospek',
    'IV.A5a Prospek permintaan rumah',
    'Menurut Saudara, bagaimana prospek permintaan rumah pada triwulan yang akan datang?',
    ['Meningkat', 'Normal', 'Turun'],
    true,
    { gen: 'eksp' },
  ),
  choice(
    'tipe_tertinggi',
    'IV.A5b Tipe dengan penjualan tertinggi',
    'Tipe rumah apa yang tingkat penjualannya diperkirakan tertinggi pada triwulan yang akan datang?',
    ['Kecil', 'Sedang', 'Besar'],
    false,
    { gen: (p) => p.tipeTertinggi },
  ),
  multi(
    'penghambat',
    'IV.A6 Faktor penghambat bisnis',
    'Sebutkan faktor utama yang menjadi penghambat bisnis perusahaan Saudara?',
    [
      'Suku Bunga KPR',
      'Uang Muka Rumah',
      'Perijinan/Birokrasi',
      'Kenaikan Harga Bahan Bangunan',
      'Pajak',
      'Keterbatasan Lahan',
      'Penambahan Infrastruktur',
      'Lainnya, sebutkan',
    ],
  ),
  ...[
    ['dana_laba', 'a. Dana sendiri: laba ditahan', 25],
    ['dana_modal', 'a. Dana sendiri: modal disetor', 15],
    ['dana_jv', 'a. Dana sendiri: Joint Venture (Konsorsium), sebutkan', 0],
    ['dana_sendiri_lain', 'a. Dana sendiri: lainnya, sebutkan', 0],
    ['dana_bank', 'b. Pinjaman Bank', 30],
    ['dana_lknb', 'c. Pinjaman Lembaga Keuangan Non Bank (nasional/internasional)', 0],
    ['dana_konsumen', 'd. Konsumen', 25],
    ['dana_lain', 'e. Lainnya', 5],
  ].map(([k, l, b]) =>
    percent(
      k,
      `IV.A7 Sumber pembiayaan: ${l.slice(3)}`,
      `Sebutkan sumber-sumber pembiayaan pembangunan properti Saudara selama triwulan laporan: ${l} (%). Total 100%`,
      b,
      { warnPP: 10, vol: b ? 2 : 0 },
      { group: 'dana_proyek', ...(b ? {} : { gen: () => 0 }) },
    ),
  ),
  multi(
    'tipe_dijual',
    'IV.B1 Tipe rumah yang dijual',
    'Tipe rumah apa saja yang dijual developer Saudara? (menentukan rincian cara pembayaran konsumen)',
    TIPE3,
    { composed: true, section: 'IV.B Demand', gen: (p) => p.tipeDijual },
  ),
  ...TIPE3.flatMap((tipe, ti) =>
    ['Cash Keras', 'Cash Bertahap', 'KPR', 'Lainnya, sebutkan'].map((cara, ci) =>
      percent(
        `bayar_${ti}_${ci}`,
        `IV.B1 ${tipe}: ${cara}`,
        `Sebutkan sumber-sumber pembiayaan yang dipakai konsumen dalam transaksi pembelian rumah dari developer Saudara: ${tipe}, ${cara} (%)`,
        [15, 20, 65, 0][ci],
        { warnPP: 10, vol: ci === 3 ? 0 : 2 },
        { group: `bayar_${ti}`, showIf: showIf(['tipe_dijual', [ti]]), ...(ci === 3 ? { gen: () => 0 } : {}) },
      ),
    ),
  ),
  choice(
    'bunga_kpr',
    'IV.B2 Suku bunga KPR',
    'Apabila sumber pembiayaannya melalui KPR Bank, tingkat bunga yang dikenakan oleh bank adalah:',
    ['<= 12%, sebutkan', '12,1% - 13,0%', '13,1% - 14,0%', '14,1% - 15,0%', '15,1% - 16,0%', '> 16,0%, sebutkan'],
    true,
    { gen: (p) => p.bungaKpr },
  ),
];

const PROYEK = [
  [
    'PT Griya Melayu Permai',
    'Perumahan Griya Melayu',
    'Pekanbaru',
    [
      ['Alamanda', 36, 90, 2, 1, 380],
      ['Bougenville', 54, 120, 3, 2, 620],
    ],
    0,
    1,
    2,
  ],
  ['PT Bumi Kampar Sejahtera', 'Kampar Residence', 'Kampar', [['Cempaka', 36, 84, 2, 1, 310]], 1, 0, 1],
  [
    'PT Dumai Indah Properti',
    'Dumai Bay Garden',
    'Dumai',
    [
      ['Teratai', 45, 105, 2, 1, 470],
      ['Melati', 70, 150, 3, 2, 820],
      ['Anggrek', 90, 180, 4, 3, 1150],
    ],
    2,
    1,
    3,
  ],
  [
    'PT Siak Hijau Lestari',
    'Siak Green Village',
    'Siak',
    [
      ['Seroja', 40, 96, 2, 1, 395],
      ['Kenanga', 60, 128, 3, 2, 690],
    ],
    0,
    2,
    2,
  ],
];

function shprPersonas() {
  return PROYEK.map(([firma, proyek, kota, tipe, real, eksp, bunga], i) => {
    const pk = `r${i + 1}`;
    const o = riauPerson(`shpr-primer/${pk}`);
    const pic = riauPerson(`shpr-primer/${pk}/pic`);
    const dom = firma
      .toLowerCase()
      .replace('pt ', '')
      .replace(/[^a-z]/g, '')
      .slice(0, 12);
    const move = real === 0 ? 1.03 : real === 2 ? 0.995 : 1;
    const slots = tipe.map(([nama, lb, lt, kt, km, harga], j) => ({
      nama,
      lb,
      lt,
      kt,
      km,
      tanah: 900 + i * 150 + j * 50,
      dibangun: 30 + j * 10,
      tunai: 1 + j,
      bertahap: 2,
      kpr: 6 + i,
      harga,
      harga2: Math.round(harga * 1.02),
      harga3: Math.round(harga * 1.05),
      presales: 6 + i,
      ready: 3 + j,
      batal0: 0,
      batalKpr: i === 2 ? 2 : 0,
      tanahEksp: Math.round((900 + i * 150 + j * 50) * move),
      terjualEksp: 10 + i + j,
      hargaEksp: Math.round(harga * move),
      hargaEksp2: Math.round(harga * 1.02 * move),
      hargaEksp3: Math.round(harga * 1.05 * move),
    }));
    const tipeDijual = [...new Set(tipe.map(([, lb]) => (lb <= 36 ? 0 : lb <= 70 ? 1 : 2)))];
    const identity = {
      nama: firma,
      alamat: o.alamat.replace(o.kota, kota) + ` ${o.kodepos}`,
      pejabat: o.nama,
      jabatan: 'Manager Marketing',
      email_pejabat: `marketing@${dom}.co.id`,
      pic: pic.nama,
      jabatan_pic: 'Staf Administrasi Penjualan',
      email_pic: `admin@${dom}.co.id`,
      telepon: o.telp,
      faks: '-',
    };
    tipe.forEach(([nama, lb], j) => {
      identity[`t${j + 1}_proyek`] = proyek;
      identity[`t${j + 1}_tipe`] = `${nama} (${lb <= 36 ? 'kecil' : lb <= 70 ? 'menengah' : 'besar'})`;
      identity[`t${j + 1}_keterangan`] = real === 0 ? 'Harga naik mengikuti bahan bangunan' : '-';
      identity[`t${j + 1}_eksp_keterangan`] =
        eksp === 0 ? 'Perkiraan naik karena permintaan menjelang akhir tahun' : '-';
    });
    return {
      key: pk,
      name: `${o.panggilan} (${firma})`,
      profile: `Manager marketing ${firma} (fiktif), pengembang ${proyek} di ${kota}; ${['membawa daftar harga', 'menjawab singkat', 'sibuk, menjawab lewat telepon', 'teliti dan rinci'][i]}`,
      channel: i === 2 ? 'phone' : 'face_to_face',
      difficulty: [2, 1, 3, 2][i],
      scenario: { real, eksp },
      slots,
      tipeDijual,
      rataKenaikan: real === 0 ? 1 : 0,
      tipeTertinggi: tipeDijual[0] === 2 ? 2 : tipeDijual[0],
      bungaKpr: bunga,
      identity,
      answers: Object.fromEntries(
        TIPE3.flatMap((_, ti) =>
          tipeDijual.includes(ti)
            ? [
                [`bayar_${ti}_0`, { amount: 10 + i * 2, unit: '%', period: null }],
                [`bayar_${ti}_1`, { amount: 20, unit: '%', period: null }],
                [`bayar_${ti}_2`, { amount: 70 - i * 2, unit: '%', period: null }],
                [`bayar_${ti}_3`, { amount: 0, unit: '%', period: null }],
              ]
            : [],
        ),
      ),
    };
  });
}

// ---------- PPKom ----------

const TERMIN = [
  '(a) Bulanan',
  '(b) Kuartalan',
  '(c) Semesteran',
  '(d) Tahunan',
  '(e) 2 Tahun sekali',
  '(f) 3 Tahun Sekali',
  '(g) Lebih dari 3 Tahun',
];
const SEWA_JUAL = ['Sewa', 'Jual'];

function profil(t) {
  return [
    text('nama', `A.2 ${t.namaLabel}`, t.namaLabel, { section: 'A. Data Profile' }),
    text('alamat', 'A.3 Alamat', 'Alamat'),
    text('kabkota', 'A.4 Kabupaten/Kota', 'Kabupaten/Kota'),
    text('provinsi', 'A.5 Provinsi', 'Provinsi'),
    text('cp1', 'A.6 Nama contact person (1)', 'Nama Contact Person (1)'),
    text('cp2', 'A.6 Nama contact person (2)', 'Nama Contact Person (2)', { required: false }),
    ...(t.key === 'hotel'
      ? [
          text('cp1_jabatan', 'A.7 Jabatan contact person (1)', 'Jabatan Contact Person (1)'),
          text('cp2_jabatan', 'A.7 Jabatan contact person (2)', 'Jabatan Contact Person (2)', { required: false }),
        ]
      : []),
    text('telp1', 'A.7 No. telepon CP (1)', 'No. Telepon CP (1)'),
    text('telp2', 'A.7 No. telepon CP (2)', 'No. Telepon CP (2)', { required: false }),
    text('faks', 'A.8 No. faksimili', 'No. Faksimili', { required: false }),
    text('hp1', 'A.9 No. mobile phone CP (1)', 'No. Mobile Phone CP (1)'),
    text('hp2', 'A.9 No. mobile phone CP (2)', 'No. Mobile Phone CP (2)', { required: false }),
    text('email1', 'A.10 E-mail CP (1)', 'E-mail CP (1)'),
    text('email2', 'A.10 E-mail CP (2)', 'E-mail CP (2)', { required: false }),
  ];
}

function pembiayaanProyek(t, no) {
  const parts =
    t.konsumen === false
      ? [
          ['dana_sendiri', 'Dana Sendiri', 60],
          ['perbankan', 'Perbankan', 40],
          ['dana_lain', 'Lainnya, Sebutkan', 0],
        ]
      : [
          ['dana_sendiri', 'Dana Sendiri', 50],
          ['perbankan', 'Perbankan', 30],
          ['uang_muka', 'Uang Muka Konsumen', 20],
          ['dana_lain', 'Lainnya, Sebutkan', 0],
        ];
  const when = t.jualOnly ? { showIf: showIf(['segmen', [1]]) } : {};
  return parts.map(([k, l, b]) =>
    percent(
      k,
      `B.${no} Pembiayaan proyek: ${l}`,
      `Pembiayaan Proyek${t.jualOnly ? ` (Khusus ${t.title} Jual)` : ''}: ${l} (%). Total angka % harus 100%`,
      b,
      { warnPP: 10, vol: b ? 2 : 0 },
      { group: 'pembiayaan', ...when, ...(b ? {} : { gen: () => 0 }) },
    ),
  );
}

/** Rows of table C.1 for both periods, asked only for rows the respondent has. */
function tabel(t) {
  const out = [];
  const gate = t.rows.length > 1;
  if (gate)
    out.push(
      multi(
        'baris',
        `C.1 ${t.rowLabel} yang dimiliki`,
        `${t.rowLabel} apa saja yang ada di properti ini? (hanya baris ini yang dirinci)`,
        t.rows,
        { composed: true, section: 'C. Perkembangan Properti', gen: (p) => p.rows },
      ),
    );
  t.rows.forEach((row, ri) => {
    for (const [period, pk] of [
      [NOW, 'now'],
      [NEXT, 'next'],
    ]) {
      for (const [ck, cl, unit, base, v] of t.cols) {
        out.push(
          number(
            `c_${ri}_${pk}_${ck}`,
            `C.1 ${row}: ${cl} (${period})`,
            `${row}: ${cl} (${period === NOW ? 'Periode Triwulan Berjalan' : 'Perkiraan Periode 1 Triwulan Ke depan'})`,
            base,
            unit,
            v,
            {
              composed: true,
              blank: true,
              ...(gate
                ? { showIf: showIf(['baris', [ri]]) }
                : out.length
                  ? {}
                  : { section: 'C. Perkembangan Properti' }),
              gen: (p) => p.cell(ri, pk, ck),
            },
          ),
        );
      }
    }
  });
  return out;
}

function infoTambahan(t) {
  const out = [];
  for (const [key, label] of [
    ['hunian', 'Tingkat hunian dibandingkan triwulan sebelumnya'],
    ['tarif', t.tarifLabel],
  ]) {
    for (const [pk, period, gen] of [
      ['real', 'Periode Triwulan Berjalan', 'real'],
      ['eksp', 'Perkiraan Periode 1 Triwulan Ke depan (dibandingkan triwulan berjalan)', 'eksp'],
    ]) {
      const k = `${key}_${pk}`;
      out.push(
        choice(
          k,
          `D. ${label} (${pk === 'real' ? 'triwulan berjalan' : 'perkiraan'})`,
          `${label} (${period})`,
          NAIK_TETAP_TURUN,
          true,
          { gen, ...(out.length ? {} : { section: 'D. Informasi Tambahan' }) },
        ),
      );
      const [naik, turun] = key === 'hunian' ? t.sebabHunian : t.sebabTarif;
      const what = key === 'hunian' ? 'tingkat hunian' : t.tarifSebabLabel;
      out.push(
        multi(
          `${k}_naik`,
          `D. Penyebab kenaikan ${what} (${pk === 'real' ? 'triwulan berjalan' : 'perkiraan'})`,
          `Penyebab kenaikan ${what} (${period})`,
          naik,
          { showIf: showIf([k, [0]]) },
        ),
      );
      out.push(
        multi(
          `${k}_turun`,
          `D. Penyebab penurunan ${what} (${pk === 'real' ? 'triwulan berjalan' : 'perkiraan'})`,
          `Penyebab penurunan ${what} (${period})`,
          turun,
          { showIf: showIf([k, [2]]) },
        ),
      );
    }
  }
  return out;
}

const pct = (key, label, txt, base, group, extra = {}) =>
  percent(key, label, txt, base, { warnPP: 10, vol: base ? 2 : 0 }, { group, ...extra });
const profilAsing = (no, who) => [
  pct('domestik', `C.${no} Profil ${who}: domestik`, `Profil ${who}: Domestik (%)`, 90, 'profil'),
  pct(
    'asing',
    `C.${no} Profil ${who}: asing/mancanegara`,
    `Profil ${who}: Asing/Mancanegara (%), mayoritas dari negara di bawah`,
    10,
    'profil',
  ),
];
const bidangNegara = (no, who) =>
  ['a', 'b', 'c'].map((x, i) =>
    text(
      `bidang_${x}`,
      `C.${no} Profil ${who} ${x}: bidang usaha dan negara`,
      `Profil ${who} mayoritas: ${x}. Bidang Usaha … Negara …`,
      { required: i === 0 },
    ),
  );
const negara = (no) =>
  ['a', 'b', 'c'].map((x, i) =>
    text(`negara_${x}`, `C.${no} Negara asal ${x}`, `Asing/Mancanegara, mayoritas: ${x}. Negara …`, {
      required: i === 0,
    }),
  );
const caraBayar = (no, kredit, title) => [
  pct(
    'bayar_kredit',
    `C.${no} Cara pembayaran: ${kredit}`,
    `Cara Pembayaran Pembeli (Khusus ${title} Jual): ${kredit} (%)`,
    40,
    'cara_bayar',
    { showIf: showIf(['segmen', [1]]) },
  ),
  pct(
    'bayar_bertahap',
    `C.${no} Cara pembayaran: cash bertahap`,
    `Cara Pembayaran Pembeli (Khusus ${title} Jual): Cash Bertahap (%)`,
    35,
    'cara_bayar',
    { showIf: showIf(['segmen', [1]]) },
  ),
  pct(
    'bayar_keras',
    `C.${no} Cara pembayaran: cash keras`,
    `Cara Pembayaran Pembeli (Khusus ${title} Jual): Cash Keras (%). Total angka % harus 100%`,
    25,
    'cara_bayar',
    { showIf: showIf(['segmen', [1]]) },
  ),
];
const tujuanBeli = (no, title, a = 'Ditempati', jualOnly = true) => [
  pct(
    'tujuan_pakai',
    `D.${no} Tujuan konsumen membeli: ${a.toLowerCase()}`,
    `Tujuan konsumen membeli unit${jualOnly ? ` (Khusus ${title} Jual)` : ''}: a) ${a} (%)`,
    60,
    'tujuan_beli',
    jualOnly ? { showIf: showIf(['segmen', [1]]) } : {},
  ),
  pct(
    'tujuan_sewa',
    `D.${no} Tujuan konsumen membeli: disewakan`,
    `Tujuan konsumen membeli unit${jualOnly ? ` (Khusus ${title} Jual)` : ''}: b) Disewakan (diinvestasikan) (%). Total angka % harus 100%`,
    40,
    'tujuan_beli',
    jualOnly ? { showIf: showIf(['segmen', [1]]) } : {},
  ),
];
const termin = (no, title) =>
  choice('termin', `B.${no} Termin pembayaran sewa`, `Termin Pembayaran Sewa (Khusus ${title} Sewa)`, TERMIN, false, {
    showIf: showIf(['segmen', [0]]),
    gen: 3,
  });
const segmen = (title) =>
  choice('segmen', 'Segmen properti', `Segmen properti ${title}: Sewa atau Jual (pilih salah satu)`, SEWA_JUAL, false, {
    gen: (p) => p.segmen,
    panel: false,
  });
const tahun = (no) => [
  yearQ('th_launching', `B.${no} Tahun launching`, 2014),
  yearQ('th_bangun', `B.${no} Tahun pembangunan pertama`, 2015),
  yearQ('th_operasi', `B.${no} Tahun operasional`, 2017),
];
const developer = () => text('developer', 'B.1 Developer', 'Developer', { section: 'B. Informasi Umum Properti' });

const SEBAB_TARIF_A = [
  [
    'Permintaan meningkat',
    'Tren harga di pasar naik',
    'Inflasi',
    'Kurs Rupiah menguat/apresiasi',
    'Tingginya biaya operasional',
    'Lainnya, sebutkan',
  ],
  ['Permintaan menurun', 'Tren harga di pasar turun', 'Persaingan pasar/kompetisi', 'Promo rate', 'Lainnya, sebutkan'],
];
const SEBAB_TARIF_B = (kurs) => [
  [
    'Permintaan meningkat',
    'Tren harga di pasar naik',
    'Inflasi',
    kurs,
    'Tingginya biaya operasional',
    'Lainnya, sebutkan',
  ],
  [
    'Permintaan menurun',
    'Tren harga di pasar turun',
    'Persaingan pasar/kompetisi',
    'Pergeseran permintaan ke wil.lain',
    'Lainnya, sebutkan',
  ],
];
const HUNIAN_KANTOR = [
  [
    'Daya beli meningkat',
    'Suku bunga deposito menurun',
    'Perekonomian membaik',
    'Aktivitas bisnis meningkat',
    'Terdapat pembeli/penyewa baru',
    'Ekspansi pembeli/penyewa lama',
    'Harga/tarif sewa menurun',
    'Lokasi yang strategis',
    'Lainnya, sebutkan',
  ],
  [
    'Daya beli menurun',
    'Suku bunga deposito meningkat',
    'Kurs Rupiah melemah/depresiasi',
    'Isu perpajakan',
    'Aktivitas bisnis menurun',
    'Pembeli/Penyewa lama pindah',
    'Pengurangan ruang/luas',
    'Harga/tarif sewa meningkat',
    'Lainnya, sebutkan',
  ],
];
const HUNIAN_LAHAN = (who) => [
  [
    'Perekonomian membaik',
    'Aktivitas bisnis meningkat',
    'Suku bunga deposito menurun',
    `Terdapat ${who} baru`,
    `Ekspansi ${who} lama`,
    who === 'pembeli' ? 'Harga jual menurun' : 'Harga jual/tarif sewa menurun',
    'Lokasi yang strategis',
    'Lainnya, sebutkan',
  ],
  [
    'Perekonomian memburuk',
    'Aktivitas bisnis menurun',
    'Suku bunga deposito meningkat',
    'Pengurangan ruang/luas',
    who === 'pembeli' ? 'Harga jual meningkat' : 'Harga jual/tarif sewa meningkat',
    'Lainnya, sebutkan',
  ],
];

const m2 = { round: 10, warn: 0.2, alert: 0.5, vol: 0.02 };
const unitV = { round: 1, warn: 0.3, alert: 0.6, vol: 0.05 };
const hargaV = { round: 1, warn: 0.08, alert: 0.2, vol: 0.01, extra: { confirm: true } };

const TYPES = [
  {
    key: 'apartemen',
    title: 'Apartemen',
    namaLabel: 'Nama Gedung/Apartemen',
    jualOnly: true,
    rowLabel: 'Tipe unit',
    rows: ['Studio (1)', 'Studio (2)', '1 BR', '2 BR', '3 BR', 'Penthouse'],
    cols: [
      ['luas', 'Luas (m²) per unit', 'm²', 30, { ...m2, round: 1 }],
      ['tersedia', 'Jumlah unit tersedia', 'unit', 60, unitV],
      ['laku', 'Jumlah unit tersewa/terjual', 'unit', 40, unitV],
      [
        'harga',
        'Harga sewa per bulan atau harga jual per unit (achieved price)',
        'Rp juta',
        6,
        { ...hargaV, max: 5000 },
      ],
      ['sc', 'Service charge per unit', 'Rp ribu/bulan', 750, hargaV],
    ],
    b: (t) => [
      developer(),
      choice('penggunaan', 'B.2 Penggunaan', 'Penggunaan (pilih salah satu)', ['Single Used', 'Mixed used'], false, {
        gen: 1,
        panel: false,
      }),
      ...tahun(3),
      number('lantai', 'B.4 Jumlah lantai', 'Jumlah Lantai', 20, 'lantai', unitV, { noPeriod: true, noHistory: true }),
      number('jumlah_unit', 'B.5 Jumlah unit', 'Jumlah Unit', 300, 'unit', unitV, { noPeriod: true }),
      ...pembiayaanProyek(t, 6),
    ],
    c: () => [
      pct(
        'lokal',
        'C.2 Profil penyewa/pembeli: lokal',
        'Profil Penyewa/Pembeli: Lokal (dari Kota/Provinsi Setempat) (%)',
        70,
        'profil',
      ),
      pct(
        'luar_kota',
        'C.2 Profil penyewa/pembeli: luar kota/provinsi',
        'Profil Penyewa/Pembeli: Luar Kota/Provinsi (%)',
        25,
        'profil',
      ),
      pct(
        'asing',
        'C.2 Profil penyewa/pembeli: asing/ekspatriat',
        'Profil Penyewa/Pembeli: Asing/Ekspatriat (%), sebutkan negaranya di bawah. Total angka % harus 100%',
        5,
        'profil',
      ),
      ...negara(2),
      ...caraBayar(3, 'Kredit Pemilikan Apartemen (KPA)', 'Apartemen'),
    ],
    sebabHunian: [
      [
        'Daya beli meningkat',
        'Suku bunga deposito menurun',
        'Perekonomian membaik',
        'Aktivitas bisnis meningkat',
        'Ekspatriat meningkat',
        'Harga/tarif sewa menurun',
        'Lokasi yang strategis',
        'Lainnya, sebutkan',
      ],
      [
        'Daya beli menurun',
        'Suku bunga deposito meningkat',
        'Kurs Rupiah melemah/depresiasi',
        'Isu perpajakan',
        'Aktivitas bisnis menurun',
        'Ekspatriat menurun',
        'Persaingan usaha/kompetitor',
        'Harga/tarif sewa meningkat',
        'Lainnya, sebutkan',
      ],
    ],
    tarifLabel: 'Tarif sewa/harga jual dibandingkan triwulan sebelumnya',
    tarifSebabLabel: 'tarif sewa/harga jual',
    sebabTarif: SEBAB_TARIF_B('Kurs Rupiah menguat/apresiasi'),
    d: () => [
      choice(
        'tipe_diminati',
        'D.5 Tipe paling diminati',
        'Apakah tipe yang paling banyak/paling diminati konsumen?',
        ['Studio', '1BR', '2BR', '3BR', 'Penthouse'],
        false,
        { gen: (p) => p.diminati ?? 1 },
      ),
    ],
    objects: [
      ['The Riau Residence', 'Pekanbaru', 0],
      ['Apartemen Sudirman Suites', 'Pekanbaru', 1],
      ['Bandar Serai Apartment', 'Pekanbaru', 0],
      ['Dumai Harbour View', 'Dumai', 1],
    ],
    rowSets: [
      [0, 2, 3],
      [2, 3],
      [0, 1, 2],
      [3, 4, 5],
    ],
  },
  {
    key: 'perkantoran',
    title: 'Perkantoran',
    namaLabel: 'Nama Gedung/Perkantoran',
    jualOnly: true,
    rowLabel: 'Tipe/lantai',
    rows: ['Ground Floor (Lantai Dasar) - khusus untuk office, bukan retail', 'Typical Floor (Lantai Tipikal)'],
    cols: [
      ['total', 'Total luasan (m²)', 'm²', 2400, m2],
      ['laku', 'Luasan leaseable/saleable (m²)', 'm²', 1900, m2],
      ['harga', 'Harga sewa/jual per m² (khusus sewa: per bulan)', 'Rp ribu/m²', 165, hargaV],
      ['sc', 'Service charge per unit (termasuk power, lighting, dan AC)', 'Rp ribu/m²', 55, hargaV],
    ],
    b: (t) => [
      developer(),
      ...tahun(2),
      number('lantai', 'B.3 Jumlah lantai', 'Jumlah Lantai', 12, 'lantai', unitV, { noPeriod: true, noHistory: true }),
      ...pembiayaanProyek(t, 4),
      termin(5, 'Perkantoran'),
    ],
    c: () => [
      percent('hunian', 'C.2 Tingkat hunian/penjualan', 'Tingkat Hunian/Tingkat Penjualan (%)', 72, {
        warnPP: 8,
        vol: 2,
      }),
      ...bidangNegara(3, 'penyewa/pembeli'),
      ...caraBayar(4, 'Kredit Pemilikan Perkantoran', 'Perkantoran'),
    ],
    sebabHunian: HUNIAN_KANTOR,
    tarifLabel: 'Tarif sewa/harga jual dibandingkan triwulan sebelumnya',
    tarifSebabLabel: 'tarif sewa/harga jual',
    sebabTarif: SEBAB_TARIF_B('Kurs Rupiah melemah'),
    d: () => [
      multi('pertimbangan', 'D.5 Pertimbangan tenant', 'Pertimbangan tenant menyewa/membeli di gedung ini:', [
        'Lokasi yang strategis',
        'Grup usaha yang sama berada pada perkantoran ini',
        'Gedung/perkantoran dimiliki oleh grup usaha/shareholders',
        'Menghindari kemacetan',
        'Banyak tenant besar yang bergabung di gedung/perkantoran ini',
        'Harga sewa/beli yang relatif murah',
        'Lainnya, sebutkan',
      ]),
      ...tujuanBeli(6, 'Perkantoran'),
    ],
    objects: [
      ['Menara Lancang Kuning', 'Pekanbaru', 0],
      ['Graha Sudirman Pekanbaru', 'Pekanbaru', 0],
      ['Riau Business Center', 'Pekanbaru', 1],
      ['Wisma Dumai Niaga', 'Dumai', 0],
    ],
    rowSets: [[0, 1], [1], [0, 1], [1]],
  },
  {
    key: 'retail',
    title: 'Retail',
    namaLabel: 'Nama Bangunan Retail (inc. Mall)',
    jualOnly: true,
    rowLabel: 'Tipe/lantai',
    rows: ['Ground Floor (Lantai Dasar)', 'Typical Floor (Lantai Tipikal)'],
    cols: [
      ['total', 'Total luasan (m²)', 'm²', 5200, m2],
      ['laku', 'Luasan leaseable/saleable (m²)', 'm²', 4300, m2],
      ['harga', 'Harga sewa/jual per m² (tidak termasuk power, lighting, dan AC)', 'Rp ribu/m²', 310, hargaV],
      ['sc', 'Service charge per m² per bulan', 'Rp ribu/m²', 85, hargaV],
    ],
    b: (t) => [
      developer(),
      ...tahun(2),
      number('kios', 'B.3 Jumlah unit kios/stan tetap', 'Jumlah Unit Kios/Stan Tetap', 180, 'unit', unitV, {
        noPeriod: true,
      }),
      number('lantai', 'B.4 Jumlah lantai', 'Jumlah Lantai', 4, 'lantai', unitV, { noPeriod: true, noHistory: true }),
      ...pembiayaanProyek(t, 5),
      termin(6, 'Retail'),
    ],
    c: () => [
      percent('hunian', 'C.2 Tingkat hunian/penjualan', 'Tingkat Hunian/Tingkat Penjualan (%)', 82, {
        warnPP: 8,
        vol: 2,
      }),
      ...[
        ['fnb', 'a. Food and Beverage (inc. foodcourt)', 30],
        ['specialty', 'b. Specialty Store (inc. fashion, watch, jewelry, shoes & bags, optic)', 30],
        ['department', 'c. Department Store', 10],
        ['hypermart', 'd. Hypermart/Supermarket', 10],
        ['anchor', 'e. Mini Anchor/Big Tenant (inc. electronic solution, gramedia, ace hardware)', 10],
        ['hiburan', 'f. Entertainment (inc. amazone, timezone, inul vista, dll)', 5],
        ['bioskop', 'g. Cinema', 5],
      ].map(([k, l, b]) =>
        pct(
          `tenant_${k}`,
          `C.3 Profil penyewa/pembeli: ${l.slice(3)}`,
          `Profil Penyewa/Pembeli: ${l} (%)`,
          b,
          'tenant',
        ),
      ),
      ...caraBayar(4, 'Kredit Pemilikan Unit/Stan', 'Retail'),
    ],
    sebabHunian: HUNIAN_KANTOR,
    tarifLabel: 'Tarif sewa/harga jual dibandingkan triwulan sebelumnya',
    tarifSebabLabel: 'tarif sewa/harga jual',
    sebabTarif: SEBAB_TARIF_B('Kurs Rupiah melemah'),
    d: () => [
      multi('pertimbangan', 'D.5 Alasan tenant', 'Alasan tenant menyewa/membeli di bangunan retail ini:', [
        'Lokasi yang strategis',
        'Grup usaha yang sama berada pada bangunan retail ini',
        'Bangunan retail dimiliki oleh grup usaha/shareholders',
        'Perluasan pasar/market',
        'Banyak tenant besar yang bergabung di bangunan retail ini',
        'Harga sewa/beli yang relatif murah',
        'Lainnya, sebutkan',
      ]),
      ...tujuanBeli(6, 'Retail'),
    ],
    objects: [
      ['Mal Lancang Kuning Plaza', 'Pekanbaru', 0],
      ['Pekanbaru Trade Center', 'Pekanbaru', 1],
      ['Dumai Grand Mall', 'Dumai', 0],
      ['Siak Square', 'Siak', 0],
    ],
    rowSets: [[0, 1], [0], [0, 1], [0]],
  },
  {
    key: 'lahan-industri',
    title: 'Lahan Industri',
    namaLabel: 'Nama Lahan Industri (Proyek)',
    jualOnly: false,
    rowLabel: 'Keterangan',
    rows: ['Lahan Industri'],
    cols: [
      ['tersedia', 'Luas area yang tersedia (m²)', 'm²', 850000, m2],
      ['laku', 'Luas area yang terjual/tersewa (m²)', 'm²', 12000, { ...m2, warn: 0.5, alert: 1 }],
      [
        'harga',
        'Harga/tarif sewa per m² per bulan (achieved price, termasuk sinking fund)',
        'Rp ribu/m²',
        1250,
        hargaV,
      ],
    ],
    b: (t) => [developer(), ...tahun(2), ...pembiayaanProyek(t, 3), termin(4, 'Lahan Industri')],
    c: () => [...profilAsing(2, 'pembeli/penyewa'), ...bidangNegara(2, 'pembeli/penyewa')],
    sebabHunian: HUNIAN_LAHAN('pembeli/penyewa'),
    tarifLabel: 'Harga/tarif sewa lahan industri dibanding triwulan sebelumnya',
    tarifSebabLabel: 'harga jual/tarif sewa lahan',
    sebabTarif: SEBAB_TARIF_A,
    d: () => tujuanBeli(5, 'Lahan Industri', 'Dipergunakan sendiri', false),
    objects: [
      ['Kawasan Industri Dumai', 'Dumai', 1],
      ['Kawasan Industri Tenayan', 'Pekanbaru', 0],
      ['Kawasan Industri Tanjung Buton', 'Siak', 1],
      ['Kawasan Industri Kampar', 'Kampar', 0],
    ],
    rowSets: [[0], [0], [0], [0]],
  },
  {
    key: 'gudang',
    title: 'Warehouse (Pergudangan)',
    namaLabel: 'Nama Bangunan Gudang (Project)',
    jualOnly: false,
    noSegmen: true,
    rowLabel: 'Keterangan',
    rows: ['Warehouse Complex'],
    cols: [
      ['tersedia', 'Luas area yang tersedia (Ha)', 'Ha', 12, { round: 0.1, warn: 0.2, alert: 0.5, vol: 0.02 }],
      ['laku', 'Luas area yang terjual (Ha)', 'Ha', 0.8, { round: 0.1, warn: 0.5, alert: 1, vol: 0.1 }],
      ['harga', 'Harga jual per m² (achieved price)', 'Rp ribu/m²', 4200, hargaV],
    ],
    b: (t) => [developer(), ...tahun(2), ...pembiayaanProyek(t, 3)],
    c: () => [...profilAsing(2, 'pembeli'), ...bidangNegara(2, 'pembeli')],
    sebabHunian: HUNIAN_LAHAN('pembeli'),
    tarifLabel: 'Harga jual bangunan (gudang) dibanding triwulan sebelumnya',
    tarifSebabLabel: 'harga jual bangunan gudang',
    sebabTarif: SEBAB_TARIF_A,
    d: () =>
      tujuanBeli(5, 'Gudang', 'Dipergunakan sendiri', false).map((q) => ({
        ...q,
        text: q.text.replace('membeli unit', 'membeli bangunan gudang'),
      })),
    objects: [
      ['Pergudangan Lintas Timur', 'Pekanbaru', 1],
      ['Kompleks Gudang Rumbai', 'Pekanbaru', 1],
      ['Dumai Logistic Park', 'Dumai', 1],
      ['Pergudangan Kubang', 'Kampar', 1],
    ],
    rowSets: [[0], [0], [0], [0]],
  },
  {
    key: 'convention-hall',
    title: 'Convention Hall',
    namaLabel: 'Nama Gedung/Bangunan',
    jualOnly: false,
    noSegmen: true,
    konsumen: false,
    rowLabel: 'Keterangan',
    rows: ['Convention Hall'],
    cols: [
      ['tersedia', 'Luas area yang tersedia untuk disewakan (m²)', 'm²', 3200, m2],
      ['laku', 'Luas area yang dipergunakan (m²)', 'm²', 1900, { ...m2, warn: 0.3, alert: 0.6 }],
      ['harga', 'Harga sewa per m² per bulan (achieved price/rate)', 'Rp ribu/m²', 95, hargaV],
    ],
    b: (t) => [
      choice(
        'jenis',
        'Jenis convention hall',
        'Jenis (pilih salah satu): Stand Alone / Hotel Facility / Office Facility',
        ['Stand Alone', 'Hotel Facility', 'Office Facility'],
        false,
        { gen: (p) => p.jenis ?? 0, panel: false },
      ),
      developer(),
      ...tahun(2),
      number('kapasitas', 'B.3 Kapasitas', 'Kapasitas (orang)', 1500, 'orang', unitV, {
        noPeriod: true,
        noHistory: true,
      }),
      ...pembiayaanProyek(t, 4),
    ],
    c: () => [
      ...profilAsing(2, 'penyewa'),
      ...negara(2),
      ...[
        ['wedding', 'a) Pernikahan (wedding)', 50],
        ['meeting', 'b) Meeting', 20],
        ['conference', 'c) Conference', 15],
        ['pameran', 'd) Pameran (exhibition)', 10],
        ['lain', 'e) Lainnya, sebutkan', 5],
      ].map(([k, l, b]) =>
        pct(
          `guna_${k}`,
          `C.3 Tujuan penggunaan: ${l.slice(3)}`,
          `Tujuan utama penggunaan convention hall: ${l} (%)`,
          b,
          'penggunaan',
        ),
      ),
    ],
    sebabHunian: [
      ['Kegiatan MICE meningkat (inc. wedding)', 'Promo rate', 'Lainnya, sebutkan'],
      [
        'Kegiatan MICE turun',
        'Faktor keamanan',
        'Persaingan usaha/kompetitor',
        'Harga/tarif sewa meningkat',
        'Aturan pemerintah',
        'Lainnya, sebutkan',
      ],
    ],
    tarifLabel: 'Tarif sewa gedung/bangunan dibanding triwulan sebelumnya',
    tarifSebabLabel: 'tarif sewa gedung/bangunan',
    sebabTarif: SEBAB_TARIF_A,
    d: () => [
      choice(
        'kinerja_real',
        'D.5 Jenis berkinerja lebih baik (triwulan ini)',
        'Jenis convention hall mana yang berkinerja lebih baik TW ini? (Periode Triwulan Berjalan)',
        ['Stand Alone', 'Hotel Facility', 'Office Facility'],
        false,
        { gen: 1 },
      ),
      choice(
        'kinerja_eksp',
        'D.5 Jenis berkinerja lebih baik (perkiraan)',
        'Jenis convention hall mana yang berkinerja lebih baik? (Perkiraan Periode 1 Triwulan Ke depan)',
        ['Stand Alone', 'Hotel Facility', 'Office Facility'],
        false,
        { gen: 1 },
      ),
    ],
    objects: [
      ['Gedung Serbaguna Bandar Serai', 'Pekanbaru', 0],
      ['Ballroom Hotel Pangeran Riau', 'Pekanbaru', 0],
      ['Dumai Convention Center', 'Dumai', 0],
      ['Balai Pertemuan Siak Sri Indrapura', 'Siak', 0],
    ],
    rowSets: [[0], [0], [0], [0]],
  },
  {
    key: 'hotel',
    title: 'Hotel',
    namaLabel: 'Nama Hotel',
    jualOnly: false,
    noSegmen: true,
    konsumen: false,
    rowLabel: 'Tipe unit kamar',
    rows: [
      'Standard/Superior atau yang setipe',
      'Deluxe atau yang setipe',
      'Grand Deluxe atau yang setipe',
      'Suite atau yang setipe',
      'Presidential Suite atau yang setipe',
      'Lainnya',
    ],
    cols: [
      ['tersedia', 'Jumlah unit tersedia', 'kamar', 60, unitV],
      ['laku', 'Jumlah unit tersewa/teroccupy', 'kamar', 40, unitV],
      ['harga', 'Harga sewa per unit/kamar (achieved price)', 'Rp ribu/malam', 650, hargaV],
    ],
    b: (t) => [
      choice(
        'kelas',
        'Kelas/bintang hotel',
        'Kelas/Bintang (pilih salah satu)',
        ['Bintang 3', 'Bintang 4', 'Bintang 5'],
        false,
        { gen: (p) => p.kelas ?? 0, panel: false },
      ),
      developer(),
      choice('kategori', 'B.2 Kategori hotel', 'Kategori Hotel', ['Chain Hotel', 'Non Chain Hotel'], false, {
        gen: (p) => p.chain ?? 0,
        panel: false,
      }),
      ...tahun(3),
      number('lantai', 'B.4 Jumlah lantai', 'Jumlah Lantai', 10, 'lantai', unitV, { noPeriod: true, noHistory: true }),
      number('kamar', 'B.5 Jumlah unit/kamar', 'Jumlah Unit/Kamar', 150, 'kamar', unitV, { noPeriod: true }),
      multi(
        'fasilitas',
        'B.6 Fasilitas hotel',
        'Fasilitas Hotel',
        ['Ruang Meeting', 'Ballroom', 'Kolam Renang', 'Spa/Sauna/Gym', 'Tennis Court', 'Lainnya, sebutkan'],
        { gen: (p) => p.fasilitas },
      ),
      number('meeting_buah', 'B.6 Ruang meeting: jumlah', 'Ruang Meeting, … buah', 4, 'buah', unitV, {
        noPeriod: true,
        showIf: showIf(['fasilitas', [0]]),
      }),
      number(
        'meeting_kapasitas',
        'B.6 Ruang meeting: total kapasitas',
        'Ruang Meeting, total kapasitas … orang',
        200,
        'orang',
        unitV,
        { noPeriod: true, showIf: showIf(['fasilitas', [0]]) },
      ),
      number('ballroom_buah', 'B.6 Ballroom: jumlah', 'Ballroom, … buah', 1, 'buah', unitV, {
        noPeriod: true,
        showIf: showIf(['fasilitas', [1]]),
      }),
      number(
        'ballroom_kapasitas',
        'B.6 Ballroom: total kapasitas',
        'Ballroom, total kapasitas … orang',
        800,
        'orang',
        unitV,
        { noPeriod: true, showIf: showIf(['fasilitas', [1]]) },
      ),
      ...pembiayaanProyek(t, 7),
    ],
    c: () => [
      ...profilAsing(2, 'penyewa kamar'),
      ...negara(2),
      ...[
        ['individu', 'Individu', 45],
        ['keluarga', 'Keluarga', 25],
        ['kelompok', 'Kelompok/Group (inc. Perusahaan)', 30],
      ].map(([k, l, b]) => pct(`tamu_${k}`, `C.3 Profil tamu: ${l}`, `Profil Tamu: ${l} (%)`, b, 'tamu')),
      number(
        'lama_tinggal',
        'C.4 Rata-rata lama tinggal',
        'Rata-rata Lama Tinggal (hari)',
        2,
        'hari',
        { round: 0.1, warn: 0.3, alert: 0.6, vol: 0.05 },
        { noPeriod: true },
      ),
      percent('okupansi', 'C.5 Rata-rata tingkat hunian', 'Rata-rata Tingkat Hunian (%)', 62, { warnPP: 8, vol: 3 }),
    ],
    sebabHunian: [
      ['Seasonality/musim liburan (peak season)', 'Kegiatan MICE meningkat', 'Promo rate', 'Lainnya, sebutkan'],
      [
        'Seasonality (low season)',
        'Kegiatan MICE turun',
        'Faktor keamanan',
        'Persaingan usaha/kompetitor',
        'Harga/tarif sewa meningkat',
        'Aturan pemerintah',
        'Lainnya, sebutkan',
      ],
    ],
    tarifLabel: 'Tarif sewa kamar dibandingkan triwulan sebelumnya',
    tarifSebabLabel: 'tarif sewa kamar',
    sebabTarif: SEBAB_TARIF_A,
    d: () => [
      ...[
        ['liburan', 'a) Liburan', 35],
        ['bisnis', 'b) Business trip', 30],
        ['dinas_swasta', 'c) Kedinasan (swasta)', 10],
        ['dinas_pemerintah', 'd) Kedinasan (pemerintah)', 20],
        ['transit', 'e) Transit', 5],
      ].map(([k, l, b]) =>
        pct(
          `tujuan_${k}`,
          `D.5 Tujuan menginap: ${l.slice(3)}`,
          `Tujuan utama menginap di hotel: ${l} (%)`,
          b,
          'tujuan_inap',
        ),
      ),
      choice(
        'bintang_terbaik',
        'D.6 Hotel bintang berkinerja lebih baik',
        'Hotel bintang berapakah yang berkinerja lebih baik TW ini?',
        ['Bintang 3', 'Bintang 4', 'Bintang 5'],
        false,
        { gen: 0 },
      ),
    ],
    objects: [
      ['Hotel Bandar Serai Pekanbaru', 'Pekanbaru', 0],
      ['Hotel Pangeran Riau', 'Pekanbaru', 0],
      ['Hotel Dumai Pesisir', 'Dumai', 0],
      ['Hotel Siak Istana', 'Siak', 0],
    ],
    rowSets: [
      [0, 1, 3],
      [0, 1, 2, 3, 4],
      [0, 1],
      [0, 1, 3],
    ],
  },
];

function ppkomPersonas(t) {
  return t.objects.map(([nama, kota, seg], i) => {
    const pk = `r${i + 1}`;
    const o = riauPerson(`ppkom-${t.key}/${pk}`);
    const o2 = riauPerson(`ppkom-${t.key}/${pk}/2`);
    const dom = nama
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .slice(0, 14);
    const real = [0, 1, 2, 0][i];
    const eksp = [0, 0, 1, 2][i];
    const rows = t.rowSets[i];
    const move = { now: 1, next: eksp === 0 ? 1.02 : eksp === 2 ? 0.98 : 1 };
    const cell = (ri, per, ck) => {
      const col = t.cols.find((c) => c[0] === ck);
      const lvl = 0.7 + ((ri * 3 + i * 5) % 7) / 10;
      let v =
        col[3] *
        lvl *
        (ck === 'harga' && seg === 1 && t.key === 'apartemen' ? 120 : 1) *
        (1 + ri * (ck === 'harga' ? 0.35 : 0));
      if (ck === 'laku')
        v = Math.min(v, t.cols.find((c) => c[0] === 'tersedia' || c[0] === 'total')?.[3] * lvl * 0.9 || v);
      if (ck === 'harga' || ck === 'laku') v *= move[per];
      const step = col[4].round ?? 1;
      return Math.max(step, Math.round(v / step) * step);
    };
    return {
      key: pk,
      name: `${o.panggilan} (${nama})`,
      profile:
        `Pengelola ${nama} (fiktif) di ${kota}, ${t.title.toLowerCase()} ${t.noSegmen ? '' : seg ? 'jual' : 'sewa'}; ${['membawa laporan okupansi', 'menjawab singkat', 'sibuk, menjawab lewat telepon', 'teliti dan rinci'][i]}`.replace(
          '  ',
          ' ',
        ),
      channel: i === 2 ? 'phone' : 'face_to_face',
      difficulty: [2, 1, 3, 2][i],
      scenario: { real, eksp },
      segmen: seg,
      rows,
      cell,
      kelas: [0, 1, 0, 0][i],
      chain: [1, 0, 1, 1][i],
      jenis: [0, 1, 0, 0][i],
      fasilitas: [[0, 2], [0, 1, 2, 3], [0], [0, 1]][i],
      diminati: [1, 2, 0, 3][i],
      identity: {
        nama,
        alamat: o.alamat.replace(o.kota, kota),
        kabkota: kota === 'Pekanbaru' || kota === 'Dumai' ? `Kota ${kota}` : `Kabupaten ${kota}`,
        provinsi: 'Riau',
        cp1: o.nama,
        cp2: o2.nama,
        cp1_jabatan: 'Sales Manager',
        cp2_jabatan: 'Front Office Manager',
        telp1: o.telp,
        telp2: '-',
        faks: '-',
        hp1: o.hp,
        hp2: o2.hp,
        email1: `sales@${dom}.co.id`,
        email2: '-',
        developer: `PT ${nama.split(' ').slice(-1)[0]} Properti Riau`,
        negara_a: 'Malaysia',
        negara_b: 'Singapura',
        negara_c: '-',
        bidang_a: 'Perkebunan sawit, Malaysia',
        bidang_b: 'Logistik, Singapura',
        bidang_c: '-',
      },
    };
  });
}

const SHPR_META = {
  group: 'SHPR',
  freq: 'Triwulanan',
  period: 'Triwulan IV 2026',
  prev_label: 'triwulan lalu',
  current_label: 'triwulan ini',
  periods: ['triwulan ini', 'triwulan lalu'],
  respondent_type: 'Pengembang perumahan',
  objective:
    'Memperoleh harga jual rumah baru per tipe, penjualan, dan sumber pembiayaan untuk menyusun indeks harga properti residensial primer.',
  reasons: [
    'Perubahan permintaan atau pesanan',
    'Perubahan biaya input atau bahan baku',
    'Faktor musiman',
    'Kebijakan atau regulasi',
    'Kondisi khusus responden (ekspansi, renovasi, dsb.)',
    'Responden salah sebut, sudah dikoreksi',
    'Lainnya (tulis di catatan)',
  ],
  pitfalls: [
    'Harga tanpa diskon, kecuali diskon berlaku untuk semua pembeli',
    'Unit terjual dihitung sejak pembayaran uang muka (DP)',
    'Jumlah unit presales + ready stock harus sama dengan total unit terjual',
  ],
  risks: ['Tipe rumah berganti', 'Harga promo atau diskon', 'Proyek habis terjual'],
  checklist: [['Enumerator', 'Memastikan tipe rumah (luas bangunan) sama dengan periode lalu']],
  groups: [
    { id: 'dana_proyek', label: 'Sumber pembiayaan pembangunan (total 100%)' },
    { id: 'bayar_0', label: 'Cara bayar konsumen tipe kecil (total 100%)' },
    { id: 'bayar_1', label: 'Cara bayar konsumen tipe menengah (total 100%)' },
    { id: 'bayar_2', label: 'Cara bayar konsumen tipe besar (total 100%)' },
  ],
  panel: true,
  reason_any_change: false,
};

export const PPKOM_META_BASE = {
  group: 'PPKom',
  freq: 'Triwulanan',
  period: 'Triwulan IV 2026',
  prev_label: 'triwulan lalu',
  current_label: 'triwulan ini',
  periods: ['triwulan ini', 'triwulan lalu'],
  objective: 'Memperoleh informasi perkembangan pasokan, permintaan, harga, dan tingkat hunian properti komersial.',
  reasons: [
    'Perubahan permintaan (penyewa baru atau keluar)',
    'Penyesuaian tarif tahunan',
    'Promosi atau diskon',
    'Perubahan luas atau spesifikasi unit',
    'Responden salah sebut, sudah dikoreksi',
    'Lainnya (tulis di catatan)',
  ],
  pitfalls: [
    'Harga sewa yang dicatat adalah achieved price, bukan harga penawaran',
    'Bedakan harga sewa per m² per bulan dan per tahun',
    'Pertanyaan "Khusus … Jual/Sewa" hanya untuk segmen yang sesuai',
  ],
  risks: ['Narasumber bukan pengelola', 'Harga promosi tercatat sebagai harga normal'],
  checklist: [['Enumerator', 'Mewawancarai pengelola yang memegang data okupansi dan tarif']],
  panel: true,
  reason_any_change: false,
};

export const PROPERTI_SURVEYS = [
  { survey_key: 'shpr-primer', title: 'SHPR Primer', meta: SHPR_META, questions: SHPR, personas: shprPersonas() },
  ...TYPES.map((t) => ({
    survey_key: `ppkom-${t.key}`,
    title: `PPKom ${t.title}`,
    meta: {
      ...PPKOM_META_BASE,
      respondent_type: `Pengelola ${t.title.toLowerCase()}`,
      groups: [
        { id: 'pembiayaan', label: 'Pembiayaan proyek (total 100%)' },
        { id: 'profil', label: 'Profil penyewa/pembeli (total 100%)' },
        { id: 'cara_bayar', label: 'Cara pembayaran (total 100%)' },
        { id: 'tujuan_beli', label: 'Tujuan membeli (total 100%)' },
        { id: 'tenant', label: 'Profil penyewa (total 100%)' },
        { id: 'penggunaan', label: 'Tujuan penggunaan (total 100%)' },
        { id: 'tamu', label: 'Profil tamu (total 100%)' },
        { id: 'tujuan_inap', label: 'Tujuan menginap (total 100%)' },
      ],
    },
    questions: [
      ...(t.noSegmen ? [] : [segmen(t.title)]),
      ...profil(t),
      ...t.b(t),
      ...tabel(t),
      ...t.c(),
      ...infoTambahan(t),
      ...t.d(),
    ],
    personas: ppkomPersonas(t),
  })),
];
