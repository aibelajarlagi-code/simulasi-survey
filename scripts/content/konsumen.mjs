// SPE (kuesioner Januari 2026; bulan disesuaikan ke periode simulasi November 2026) dan Survei Konsumen (kuesioner Okt 2026): seluruh pertanyaan.
// SPE: rincian penjualan ±39 jenis barang hanya untuk kelompok barang yang dijual responden.
// SK: periode survei Desember 2026; pertanyaan "… bulan yang lalu/akan datang" menanyakan bulan pembanding.
import { choice, multi, NAIK_TETAP_TURUN, number, percent, riauPerson, showIf, text } from './lib.mjs';

// ---------- SPE ----------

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
  'Lain-lain sebutkan',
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
  'Lain-lain sebutkan',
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
  'Lain-lain sebutkan',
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
  'Lain-lain sebutkan',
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

/** [kelompok, key, jenis barang, Rp juta per bulan] — perincian total penjualan di kuesioner SPE. */
const SPE_ROWS = [
  ['Kendaraan', 'mobil', 'Mobil', 2400],
  ['Kendaraan', 'motor', 'Motor', 900],
  ['Suku cadang dan aksesori', 'sc_mobil', 'Suku cadang dan aksesori mobil', 180],
  ['Suku cadang dan aksesori', 'sc_motor', 'Suku cadang dan aksesori motor', 95],
  ['Makanan, minuman, dan tembakau', 'bahan_makanan', 'Bahan makanan', 520],
  ['Makanan, minuman, dan tembakau', 'makanan_jadi', 'Makanan jadi', 260],
  ['Makanan, minuman, dan tembakau', 'minuman', 'Minuman', 180],
  ['Makanan, minuman, dan tembakau', 'tembakau', 'Tembakau', 210],
  ['Bahan bakar kendaraan bermotor', 'dex', 'BBM: Dexlite dan Pertamina Dex', 310],
  ['Bahan bakar kendaraan bermotor', 'pertamax', 'BBM: Pertamax (termasuk Pertamax Turbo dan Green)', 640],
  ['Bahan bakar kendaraan bermotor', 'solar', 'BBM: Solar', 820],
  ['Bahan bakar kendaraan bermotor', 'pertalite', 'BBM: Pertalite', 1450],
  ['Bahan bakar kendaraan bermotor', 'pelumas', 'Minyak pelumas', 60],
  ['Peralatan informasi dan komunikasi', 'elektronik_av', 'Elektronik (audio/video)', 240],
  ['Peralatan informasi dan komunikasi', 'komputer', 'Komputer dan perlengkapannya', 310],
  ['Peralatan informasi dan komunikasi', 'telekomunikasi', 'Perlengkapan telekomunikasi', 420],
  ['Peralatan informasi dan komunikasi', 'voucher', 'Penjualan voucher dan paket data', 150],
  ['Perlengkapan rumah tangga lainnya', 'semen', 'Semen', 380],
  ['Perlengkapan rumah tangga lainnya', 'pasir', 'Pasir', 120],
  ['Perlengkapan rumah tangga lainnya', 'konstruksi_logam', 'Bahan konstruksi dari logam', 260],
  ['Perlengkapan rumah tangga lainnya', 'konstruksi_kayu', 'Bahan konstruksi dari kayu', 140],
  [
    'Perlengkapan rumah tangga lainnya',
    'konstruksi_tanah',
    'Bahan konstruksi dari tanah liat, semen, pasir, dan kapur',
    110,
  ],
  ['Perlengkapan rumah tangga lainnya', 'perlengkapan_konstruksi', 'Perlengkapan konstruksi', 90],
  ['Perlengkapan rumah tangga lainnya', 'meubel', 'Meubel', 130],
  ['Perlengkapan rumah tangga lainnya', 'elektronik_lain', 'Elektronik (selain audio/video)', 210],
  ['Perlengkapan rumah tangga lainnya', 'perabot', 'Perabot rumah tangga', 85],
  ['Perlengkapan rumah tangga lainnya', 'tekstil', 'Tekstil', 70],
  ['Barang budaya dan rekreasi', 'mainan', 'Mainan anak-anak', 45],
  ['Barang budaya dan rekreasi', 'kertas', 'Kertas, karton, cetakan (termasuk majalah)', 35],
  ['Barang budaya dan rekreasi', 'alat_tulis', 'Alat tulis', 40],
  ['Barang budaya dan rekreasi', 'olahraga', 'Alat olahraga', 30],
  ['Sandang', 'pakaian', 'Pakaian jadi', 260],
  ['Sandang', 'alas_kaki', 'Alas kaki dan perlengkapannya', 120],
  ['Sandang', 'kacamata', 'Kacamata, perhiasan, jam', 90],
  ['Sandang', 'tas', 'Tas, dompet, koper, ransel', 70],
  ['Barang lainnya', 'farmasi', 'Farmasi', 140],
  ['Barang lainnya', 'kosmetik', 'Kosmetik', 160],
  ['Barang lainnya', 'elpiji', 'Elpiji untuk rumah tangga', 90],
  ['Barang lainnya', 'kimia_rt', 'Barang kimia untuk rumah tangga', 75],
];
const SPE_GROUPS = [...new Set(SPE_ROWS.map((r) => r[0]))];
const ALASAN_BARIS = [
  'Tidak ada perubahan',
  ...ALASAN_NAIK_JUAL.map((x) => `Naik: ${x}`),
  ...ALASAN_TURUN_JUAL.map((x) => `Turun: ${x}`),
];
const OMZET = { warn: 0.15, alert: 0.3, round: 1, vol: 0.05 };

/** Reason for a row's movement, consistent with the persona's direction. */
const alasanGen = (dirKey) => (p) => {
  const dir = p.scenario[dirKey];
  if (dir === 1) return 0;
  const base = dir === 0 ? 1 : 1 + ALASAN_NAIK_JUAL.length;
  return base + p.alasan[dirKey];
};

function speBlock(p, no, a, horizon, kind) {
  const jual = kind === 'jual';
  const gen = (p2) => p2.speBlocks[p][0];
  const genTetap = (p2) => p2.speBlocks[p][1] ?? 1;
  return [
    choice(
      p,
      `${no}a. ${jual ? 'Ekspektasi penjualan' : 'Perkiraan harga (IHK)'} ${horizon}`,
      a,
      NAIK_TETAP_TURUN,
      true,
      { gen, section: jual ? 'Ekspektasi Penjualan' : 'Ekspektasi Harga' },
    ),
    choice(
      `${p}_tetap`,
      `${no}b. Makna "tetap"`,
      'Jika menjawab tetap, apakah yang anda maksud dengan "tetap"? (pilih satu jawaban saja)',
      jual ? TETAP_JUAL : TETAP_HARGA,
      false,
      { gen: genTetap, showIf: showIf([p, [1]]) },
    ),
    percent(
      `${p}_pct`,
      `${no}. Besaran perubahan (%)`,
      `Berapa persen ${jual ? 'kenaikan/penurunan rata-rata Total Penjualan' : 'inflasi/deflasi'} tersebut?`,
      jual ? 6 : 2.5,
      { warnPP: jual ? 5 : 1.5, round: 0.1, vol: jual ? 1.5 : 0.3 },
      { composed: true, showIf: showIf([p, [0, 2]], [`${p}_tetap`, [0, 2]]) },
    ),
    multi(
      `${p}_naik`,
      `${no}c. Alasan naik`,
      'Apabila jawaban Saudara naik, sebutkan alasannya (jawaban dapat lebih dari satu)',
      jual ? ALASAN_NAIK_JUAL : ALASAN_NAIK_HARGA,
      { showIf: showIf([p, [0]], [`${p}_tetap`, [0]]) },
    ),
    multi(
      `${p}_turun`,
      `${no}c. Alasan turun`,
      'Apabila jawaban Saudara turun, sebutkan alasannya (jawaban dapat lebih dari satu)',
      jual ? ALASAN_TURUN_JUAL : ALASAN_TURUN_HARGA,
      { showIf: showIf([p, [2]], [`${p}_tetap`, [2]]) },
    ),
  ];
}

const SPE = [
  text('nama', '1. Nama perusahaan', 'Nama Perusahaan', { section: 'Informasi Umum Responden' }),
  text('alamat', '2. Alamat', 'Alamat (dan kode pos)'),
  text('pejabat', '3. Nama pejabat yang menjawab', 'Nama Pejabat yang Menjawab'),
  text('jabatan', '4. Jabatan', 'Jabatan'),
  text('telepon', '5. Nomor telepon', 'Nomor Telepon'),
  text('faks', '6. Nomor faksimili', 'Nomor Faksimili', { required: false }),
  text('email', '7. Alamat email', 'Alamat Email'),
  text('npwp', '8. NPWP (opsional)', 'No. NPWP (opsional)', { required: false }),
  number(
    'omzet_jan',
    'Total omset penjualan November 2026',
    'Berapakah Total Omset Penjualan Perusahaan Saudara? (November 2026, juta Rupiah)',
    1200,
    'Rp juta',
    OMZET,
    { section: 'Pertanyaan Kuantitatif', gen: (p) => p.rowsTotal('jan') },
  ),
  number(
    'omzet_feb',
    'Total omset penjualan Desember 2026 (perkiraan)',
    'Berapakah Total Omset Penjualan Perusahaan Saudara? (Desember 2026, angka perkiraan, juta Rupiah)',
    1180,
    'Rp juta',
    OMZET,
    { gen: (p) => p.rowsTotal('feb') },
  ),
  multi(
    'kelompok',
    'Kelompok barang yang dijual',
    'Perincian total penjualan: kelompok barang apa saja yang dijual perusahaan Saudara? (hanya kelompok ini yang dirinci)',
    SPE_GROUPS,
    { composed: true, gen: (p) => p.groups.map((g) => SPE_GROUPS.indexOf(g)) },
  ),
  ...SPE_ROWS.flatMap(([group, key, label, base]) => {
    const when = showIf(['kelompok', [SPE_GROUPS.indexOf(group)]]);
    return [
      number(
        `${key}_jan`,
        `${label}: November 2026`,
        `Perincian total penjualan ${label.toLowerCase()} November 2026 (juta Rupiah)`,
        base,
        'Rp juta',
        OMZET,
        { composed: true, showIf: when, blank: true, gen: (p) => p.row(key, 'jan') },
      ),
      choice(
        `${key}_alasan_jan`,
        `${label}: alasan November`,
        `Alasan kenaikan/penurunan penjualan ${label.toLowerCase()} November 2026`,
        ALASAN_BARIS,
        false,
        { composed: true, showIf: when, gen: alasanGen('real') },
      ),
      number(
        `${key}_feb`,
        `${label}: Desember 2026 (perkiraan)`,
        `Perincian total penjualan ${label.toLowerCase()} Desember 2026 (angka perkiraan, juta Rupiah)`,
        base,
        'Rp juta',
        OMZET,
        { composed: true, showIf: when, blank: true, gen: (p) => p.row(key, 'feb') },
      ),
      choice(
        `${key}_alasan_feb`,
        `${label}: alasan Desember`,
        `Alasan kenaikan/penurunan penjualan ${label.toLowerCase()} Desember 2026 (perkiraan)`,
        ALASAN_BARIS,
        false,
        { composed: true, showIf: when, gen: alasanGen('eksp') },
      ),
    ];
  }),
  ...speBlock(
    'eksp_jual_3',
    1,
    'Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 3 bulan mendatang (bulan Februari 2027 dibandingkan dengan bulan November 2026)?',
    '3 bulan',
    'jual',
  ),
  ...speBlock(
    'eksp_jual_6',
    2,
    'Bagaimana ekspektasi Saudara mengenai rata-rata Total Penjualan Saudara dalam 6 bulan mendatang (bulan Mei 2027 dibandingkan dengan bulan November 2026)?',
    '6 bulan',
    'jual',
  ),
  ...speBlock(
    'eksp_harga_3',
    4,
    'Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 3 bulan mendatang (bulan Februari 2027 dibandingkan dengan bulan November 2026)?',
    '3 bulan',
    'harga',
  ),
  ...speBlock(
    'eksp_harga_6',
    5,
    'Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 6 bulan mendatang (bulan Mei 2027 dibandingkan dengan bulan November 2026)?',
    '6 bulan',
    'harga',
  ),
  ...speBlock(
    'eksp_harga_12',
    6,
    'Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK) dalam 12 bulan mendatang (bulan November 2027 dibandingkan dengan bulan November 2026)?',
    '12 bulan',
    'harga',
  ),
  ...[2025, 2026, 2027].map((y) =>
    percent(
      `inflasi_${y}`,
      `7. Perkiraan inflasi akhir tahun ${y}`,
      `Bagaimana perkiraan Saudara mengenai perubahan harga barang/jasa secara umum selama setahun yang diukur berdasarkan inflasi Indeks Harga Konsumen (IHK)? Akhir tahun ${y} (Keterangan: inflasi nasional 2023 2,61% yoy, 2024 1,57% yoy, dan 2025 target 2,5% ±1 yoy)`,
      2.6 + (y - 2025) * 0.1,
      { warnPP: 1.5, round: 0.1, vol: 0.2 },
    ),
  ),
];
// Omzet Desember dan perincian Desember adalah angka perkiraan untuk periode Desember.
for (const q of SPE) if (q.key.endsWith('_feb') && q.type === 'number') q.validation.period = 'Desember 2026';
for (const q of SPE) if (q.type === 'number') q.validation.na = 'Tidak menjual';

const SPE_FIRMS = [
  [
    'PT Mobilindo Riau Motor',
    'Dealer mobil dan bengkel resmi',
    ['Kendaraan', 'Suku cadang dan aksesori'],
    'Pekanbaru',
    'Kepala Administrasi',
  ],
  [
    'PT SPBU Lintas Timur',
    'Stasiun pengisian bahan bakar',
    ['Bahan bakar kendaraan bermotor', 'Makanan, minuman, dan tembakau'],
    'Pelalawan',
    'Pengawas SPBU',
  ],
  [
    'CV Selular Bandar',
    'Toko ponsel, elektronik, dan voucher',
    ['Peralatan informasi dan komunikasi', 'Perlengkapan rumah tangga lainnya'],
    'Pekanbaru',
    'Pemilik',
  ],
  [
    'PT Swalayan Melayu Raya',
    'Supermarket',
    ['Makanan, minuman, dan tembakau', 'Barang lainnya', 'Sandang', 'Barang budaya dan rekreasi'],
    'Dumai',
    'Manajer Toko',
  ],
];
const SPE_BLOCKS = [
  { eksp_jual_3: [0], eksp_jual_6: [1, 1], eksp_harga_3: [0], eksp_harga_6: [0], eksp_harga_12: [1, 1] },
  { eksp_jual_3: [1, 0], eksp_jual_6: [0], eksp_harga_3: [1, 1], eksp_harga_6: [0], eksp_harga_12: [0] },
  { eksp_jual_3: [2], eksp_jual_6: [2], eksp_harga_3: [0], eksp_harga_6: [1, 2], eksp_harga_12: [0] },
  { eksp_jual_3: [1, 1], eksp_jual_6: [1, 0], eksp_harga_3: [0], eksp_harga_6: [0], eksp_harga_12: [2] },
];
const SPE_DIR = [
  { real: 0, eksp: 0 },
  { real: 1, eksp: 1 },
  { real: 2, eksp: 2 },
  { real: 0, eksp: 2 },
];

function spePersonas() {
  return SPE_FIRMS.map(([firma, jenis, groups, kota, jabatan], i) => {
    const pk = `r${i + 1}`;
    const o = riauPerson(`spe/${pk}`);
    const sc = SPE_DIR[i];
    const values = {};
    for (const [g, key, , base] of SPE_ROWS) {
      if (!groups.includes(g)) continue;
      const lvl = 0.6 + ((i * 7 + key.length) % 9) / 10;
      const jan = Math.round(base * lvl);
      const move = sc.eksp === 0 ? 1.04 : sc.eksp === 2 ? 0.95 : 1;
      values[key] = { jan, feb: Math.round(jan * move) };
    }
    const sum = (m) => Object.values(values).reduce((a, v) => a + v[m], 0);
    return {
      key: pk,
      name: `${o.panggilan} (${firma})`,
      profile: `${jabatan} ${firma} (fiktif), ${jenis.toLowerCase()} di ${kota}`,
      channel: i >= 2 ? 'phone' : 'face_to_face',
      difficulty: [2, 1, 3, 2][i],
      scenario: sc,
      groups,
      alasan: { real: [1, 0, 1, 3][i], eksp: [5, 0, 7, 3][i] },
      speBlocks: SPE_BLOCKS[i],
      row: (key, m) => values[key][m],
      rowsTotal: sum,
      identity: {
        nama: firma,
        alamat: `${o.alamat} ${o.kodepos}`,
        pejabat: o.nama,
        jabatan,
        telepon: o.telp,
        faks: '-',
        email: `admin@${firma
          .toLowerCase()
          .replace(/pt |cv /g, '')
          .replace(/[^a-z]/g, '')
          .slice(0, 12)}.co.id`,
        npwp: o.npwp,
      },
    };
  });
}

// ---------- SK ----------

const SKALA = (naik, turun) => [
  `${naik} cukup banyak`,
  `Sedikit ${naik.toLowerCase()}`,
  'Sama',
  `Sedikit ${turun.toLowerCase()}`,
  `${turun} cukup banyak`,
];
const LAINNYA = 'Lainnya, sebutkan';
const SK_REF = { saat6: 'Juni 2026', depan6: 'Juni 2027', saat3: 'September 2026', depan3: 'Maret 2027' };

function skItem(key, no, label, txt, options, naik, turun, ref) {
  const out = [
    choice(key, `${no}. ${label}`, txt, options, true, {
      scale5: true,
      gen: (p) => p.sk[key],
      section: no === 'B2' ? 'B. Keyakinan Konsumen' : undefined,
    }),
  ];
  out.at(-1).validation = { ...out.at(-1).validation, noNa: true, askMonth: true, refMonth: ref };
  if (naik)
    out.push(
      multi(
        `${key}_naik`,
        `${no}. Alasan ${options[0].split(' ')[0].toLowerCase()}`,
        `Alasan menjawab ${lowerFirst(options[1].replace('Sedikit ', ''))} (banyak/sedikit), dapat lebih dari 1 jawaban`,
        naik,
        { showIf: showIf([key, [0, 1]]) },
      ),
    );
  if (turun)
    out.push(
      multi(
        `${key}_turun`,
        `${no}. Alasan ${options[4].split(' ')[0].toLowerCase()}`,
        `Alasan menjawab ${lowerFirst(options[3].replace('Sedikit ', ''))} (banyak/sedikit), dapat lebih dari 1 jawaban`,
        turun,
        { showIf: showIf([key, [3, 4]]) },
      ),
    );
  return out;
}
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const SUMBER_UTANG = [
  'Bank Umum',
  'BPR',
  'Perusahaan pembiayaan (Leasing)',
  'Koperasi/Pegadaian/Lembaga Perkreditan Desa/Baitul Maal wa Tamwil (BMT)',
  'Pinjaman online (Fintech)',
  'Toko/Agen/Supplier/Distributor Barang Dagangan',
  'Kantor/Atasan/Majikan/Keluarga/Tetangga/Teman/Arisan',
  'Rentenir',
];
const JENIS_UTANG = [
  'Kredit Pemilikan Rumah (KPR)',
  'Kredit Kendaraan Bermotor (KKB)',
  'Multiguna, sebutkan (Modal Usaha, Pendidikan, Kesehatan, lainnya)',
  'Peralatan Rumah Tangga',
  'Kartu Kredit',
  'Pembiayaan/Utang Lainnya, sebutkan',
];
const BIDANG = [
  'Pertanian, kehutanan, dan perikanan',
  'Pertambangan dan penggalian',
  'Industri pengolahan',
  'Pengadaan listrik dan gas',
  'Pengadaan air, pengelolaan sampah, limbah, dan daur ulang',
  'Konstruksi',
  'Perdagangan besar dan eceran, reparasi mobil dan sepeda motor',
  'Transportasi dan pergudangan',
  'Penyediaan akomodasi dan makan minum',
  'Informasi dan komunikasi',
  'Jasa keuangan dan Asuransi',
  'Real estate',
  'Jasa perusahaan',
  'Administrasi pemerintahan, pertahanan, dan jaminan sosial wajib',
  'Jasa pendidikan',
  'Jasa kesehatan dan kegiatan sosial',
  'Jasa lainnya',
  'Ibu rumah tangga',
  'Pensiunan',
];

const SK = [
  text('nama', 'A. Nama', 'Nama', { section: 'A. Informasi Umum Responden' }),
  text('alamat', 'A. Alamat', 'Alamat'),
  text('desa', 'A. Desa/Kelurahan', 'Desa/Kelurahan'),
  text('kecamatan', 'A. Kecamatan', 'Kecamatan'),
  text('kabkota', 'A. Kabupaten/Kota', 'Kabupaten/Kota'),
  choice('jk', 'A. Jenis kelamin', 'Jenis Kelamin', ['Laki-laki', 'Perempuan'], false, {
    gen: (p) => p.jk,
    panel: false,
  }),
  text('telepon', 'A. No. telepon/HP', 'No. Telepon / HP'),
  text('ktp', 'A. No. KTP', 'No. KTP (16 digit)'),
  choice(
    'pengeluaran',
    'A. Pengeluaran rumah tangga/bulan',
    'Pengeluaran rumah tangga/bulan (pengeluaran belanja rutin termasuk pendidikan, listrik, air, telekomunikasi, makan & minum, wisata, transportasi, kesehatan, dan keperluan bayi; di luar cicilan kredit, asuransi)',
    [
      'Rp1,0-2 juta',
      'Rp2,1-3 juta',
      'Rp3,1-4 juta',
      'Rp4,1-5 juta',
      'Rp5,1-6 juta',
      'Rp6,1-7 juta',
      'Rp7,1-8 juta',
      '>Rp8 juta',
    ],
    false,
    { gen: (p) => p.pengeluaran, panel: false },
  ),
  choice('umur', 'A. Umur', 'Umur', ['20-30 tahun', '31-40 tahun', '41-50 tahun', '51-60 tahun', '>60 tahun'], false, {
    gen: (p) => p.umur,
    panel: false,
  }),
  choice('pendidikan', 'A. Pendidikan', 'Pendidikan', ['SMA', 'Diploma', 'Sarjana', 'S2 / S3'], false, {
    gen: (p) => p.pendidikan,
    panel: false,
  }),
  choice(
    'kategori_kerja',
    'A. Kategori pekerjaan',
    'Kategori pekerjaan (Formal: berusaha dibantu pekerja tetap dan dibayar, buruh/karyawan/pegawai. Informal: berusaha sendiri, berusaha dibantu buruh tidak tetap/tak dibayar, pekerja bebas, pekerja keluarga/tak dibayar)',
    ['Formal', 'Informal'],
    false,
    { gen: (p) => p.formal, panel: false },
  ),
  choice('bidang_kerja', 'A. Bidang pekerjaan', 'Bidang pekerjaan (sesuai definisi KBLI dari BPS)', BIDANG, false, {
    gen: (p) => p.bidang,
    panel: false,
  }),
  number(
    'anggota_rt',
    'A. Jumlah anggota rumah tangga',
    'Jumlah anggota rumah tangga yang tinggal dan makan dari satu dapur (sesuai SUSENAS)',
    4,
    'orang',
    { round: 1, warn: 0.5, alert: 1, vol: 0 },
    { noPeriod: true, gen: (p) => p.anggota },
  ),
  ...skItem(
    'kegiatan_usaha',
    'B2',
    'Kondisi kegiatan usaha 6 bulan mendatang',
    'Menurut perkiraan Bapak/Ibu, bagaimana kondisi kegiatan usaha di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini?',
    ['Semakin jauh membaik', 'Sedikit membaik', 'Sama', 'Sedikit memburuk', 'Semakin jauh memburuk'],
    [
      'Subsidi/insentif Pemerintah meningkat',
      'Pembiayaan perbankan semakin mudah',
      'Perbaikan infrastruktur meningkat',
      'Kenaikan harga terkendali',
      LAINNYA,
    ],
    [
      'Proses perizinan semakin sulit',
      'Pembiayaan perbankan semakin susah',
      'Perbaikan infrastruktur menurun',
      'Kenaikan harga tidak terkendali',
      LAINNYA,
    ],
    SK_REF.depan6,
  ),
  ...skItem(
    'penghasilan',
    'B3',
    'Penghasilan saat ini',
    'Bagaimana perubahan penghasilan Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu?',
    SKALA('Meningkat', 'Menurun'),
    [
      'Kenaikan gaji/upah/omzet utama: kenaikan UMP/UMR/adjustment dari perusahaan',
      'Kenaikan gaji/upah/omzet utama: bonus atau insentif tambahan',
      'Kenaikan gaji/upah/omzet utama: promosi jabatan',
      'Kenaikan gaji/upah/omzet utama: peningkatan harga produk/jasa yang dijual',
      'Kenaikan gaji/upah/omzet utama: peningkatan permintaan/volume produk/jasa yang dijual',
      'Kenaikan gaji/upah/omzet utama: peningkatan investasi atau keuntungan dari aset keuangan',
      'Kenaikan gaji/upah/omzet utama: adanya bantuan atau subsidi dari pemerintah',
      'Menambah pekerjaan (termasuk diversifikasi usaha)',
      LAINNYA,
    ],
    [
      'Penurunan gaji/upah/omzet utama: penurunan permintaan terhadap produk/jasa',
      'Penurunan gaji/upah/omzet utama: persaingan usaha yang semakin ketat',
      'Penurunan gaji/upah/omzet utama: pengurangan jam kerja atau shift kerja',
      'Penurunan gaji/upah/omzet utama: gangguan usaha akibat bencana alam atau faktor eksternal lainnya',
      'Penurunan gaji/upah/omzet utama: penurunan investasi atau keuntungan dari aset keuangan',
      'Penurunan gaji/upah/omzet utama: berkurangnya bantuan atau subsidi dari pemerintah',
      'Hilangnya pekerjaan tambahan',
      LAINNYA,
    ],
    SK_REF.saat6,
  ),
  ...skItem(
    'eksp_penghasilan',
    'B4',
    'Penghasilan 6 bulan mendatang',
    'Menurut perkiraan Bapak/Ibu, bagaimana perubahan penghasilan Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini?',
    SKALA('Meningkat', 'Menurun'),
    [
      'Akan ada kenaikan/tambahan gaji/upah',
      'Akan ada kenaikan omzet',
      'Akan ada kenaikan tambahan pendapatan di luar gaji/upah/omzet',
      LAINNYA,
    ],
    [
      'Akan ada penurunan gaji/upah',
      'Akan ada penurunan omzet',
      'Akan ada penurunan tambahan pendapatan di luar gaji/upah/omzet',
      LAINNYA,
    ],
    SK_REF.depan6,
  ),
  ...skItem(
    'lapker',
    'B5',
    'Lapangan kerja saat ini',
    'Bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu saat ini dibandingkan 6 bulan yang lalu?',
    SKALA('Meningkat', 'Menurun'),
    [
      'Kondisi ekonomi membaik',
      'Peningkatan permintaan',
      'Kebijakan pemerintah yang mendukung penciptaan lapangan kerja',
      'Relokasi industri atau perusahaan ke daerah',
      'Investasi baru di daerah',
      LAINNYA,
    ],
    [
      'Kondisi ekonomi memburuk',
      'Perusahaan/usaha tutup',
      'Pemutusan Hubungan Kerja Massal',
      'Automasi yang menggantikan tenaga kerja manusia',
      'Penurunan investasi atau relokasi industri ke luar daerah',
      'Kesenjangan ketrampilan',
      'Berkurangnya proyek pemerintah atau swasta yang menyerap tenaga kerja',
      LAINNYA,
    ],
    SK_REF.saat6,
  ),
  ...skItem(
    'eksp_lapker',
    'B6',
    'Lapangan kerja 6 bulan mendatang',
    'Menurut perkiraan Bapak/Ibu, bagaimana ketersediaan lapangan kerja di kota Bapak/Ibu pada 6 bulan yang akan datang dibandingkan saat ini?',
    SKALA('Meningkat', 'Menurun'),
    [
      'Kondisi ekonomi membaik',
      'Kegiatan/proyek Pemerintah/Swasta meningkat',
      'Perusahaan asing semakin banyak beroperasi di Indonesia',
      'Akses kredit ke Perbankan semakin mudah',
      LAINNYA,
    ],
    [
      'Kondisi ekonomi memburuk',
      'Kegiatan/proyek Pemerintah/Swasta menurun',
      'Perusahaan asing semakin sedikit beroperasi di Indonesia',
      'Akses kredit ke Perbankan semakin susah',
      LAINNYA,
    ],
    SK_REF.depan6,
  ),
  ...skItem(
    'durable',
    'B7',
    'Pengeluaran barang tahan lama',
    'Bagaimana pengeluaran Bapak/Ibu untuk konsumsi barang-barang tahan lama (seperti barang elektronik, furnitur, kendaraan, perhiasan) saat ini dibandingkan 6 bulan yang lalu?',
    SKALA('Meningkat', 'Menurun'),
    [
      'Belanja furnitur dan perabotan rumah tangga meningkat',
      'Belanja kendaraan (sepeda motor, mobil) meningkat',
      'Belanja elektronik (HP, TV, AC, lemari es) meningkat',
      'Belanja perhiasan meningkat',
      LAINNYA,
    ],
    [
      'Belanja furnitur dan perabotan rumah tangga menurun',
      'Belanja kendaraan (sepeda motor, mobil) menurun',
      'Belanja elektronik (HP, TV, AC, lemari es) menurun',
      'Belanja perhiasan menurun',
      LAINNYA,
    ],
    SK_REF.saat6,
  ),
  ...skItem(
    'wisata',
    'B8',
    'Pengeluaran wisata saat ini',
    'Bagaimana pengeluaran Bapak/Ibu untuk berwisata saat ini baik di dalam maupun di luar negeri, dibandingkan 3 bulan yang lalu? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll)',
    SKALA('Meningkat', 'Menurun'),
    null,
    null,
    SK_REF.saat3,
  ),
  ...skItem(
    'eksp_wisata',
    'B9',
    'Pengeluaran wisata 3 bulan mendatang',
    'Bagaimana perkiraan pengeluaran Bapak/Ibu untuk berwisata, baik di dalam maupun di luar negeri, pada 3 bulan yang akan datang dibandingkan saat ini? (termasuk juga jalan-jalan ke pusat perbelanjaan/mal, taman rekreasi, makan di rumah makan/restoran, dll)',
    SKALA('Meningkat', 'Menurun'),
    null,
    null,
    SK_REF.depan3,
  ),
  multi(
    'rencana_wisata',
    'B10. Rencana berwisata 3 bulan mendatang',
    'Apakah Bapak/Ibu atau anggota rumah tangga lain berencana untuk berwisata dalam 3 bulan yang akan datang (yaitu sampai dengan bulan Maret 2027)? Rencana berwisata yang dimaksud adalah rencana yang benar-benar akan dilaksanakan, bukan sekedar harapan atau keinginan. (Jawaban dapat lebih dari satu)',
    [
      'Berwisata di dalam kota/provinsi',
      'Berwisata di luar kota/provinsi',
      'Berwisata ke luar negeri',
      'Belum berencana',
    ],
    { gen: (p) => p.wisata },
  ),
  choice(
    'rencana_rumah',
    'C3. Rencana membeli/membangun rumah',
    'Dalam 12 bulan yang akan datang, apakah Bapak/Ibu berencana membeli/membangun rumah?',
    ['Ya, sangat mungkin', 'Ya, cukup mungkin', 'Tidak mungkin', 'Sama sekali tidak mungkin', 'Tidak tahu'],
    false,
    { gen: (p) => p.rumah, section: 'C. Kondisi Keuangan Konsumen', panel: false },
  ),
  choice(
    'investasi',
    'C4. Pilihan utama investasi',
    'Dalam 12 bulan ke depan, apabila terdapat kelebihan dana (baik yang berasal dari penghasilan rutin maupun penghasilan tambahan), jenis investasi apa yang menjadi pilihan utama Bapak/Ibu?',
    ['Tabungan/deposito', 'Emas/perhiasan', 'Saham/reksadana', 'Properti (tanah, rumah, apartemen)', 'Lainnya'],
    false,
    { gen: (p) => p.investasi, panel: false },
  ),
  percent(
    'prop_konsumsi',
    'C5. Porsi penghasilan untuk konsumsi',
    'Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Konsumsi',
    68,
    { warnPP: 10, vol: 0, noNa: true },
    { group: 'alokasi' },
  ),
  percent(
    'prop_cicilan',
    'C5. Porsi penghasilan untuk cicilan',
    'Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Pembayaran cicilan/pinjaman (pembayaran cicilan rumah, cicilan kendaraan, utang lainnya)',
    12,
    { warnPP: 10, vol: 0, noNa: true },
    { group: 'alokasi' },
  ),
  percent(
    'prop_tabungan',
    'C5. Porsi penghasilan untuk tabungan',
    'Pada bulan ini, berapa persen penghasilan Bapak/Ibu yang digunakan untuk: Tabungan (sisa pendapatan yang tidak habis dikonsumsi). Total 100%',
    20,
    { warnPP: 10, vol: 0, noNa: true },
    { group: 'alokasi' },
  ),
  choice(
    'utang',
    'C11. Mengambil/menambah utang bulan ini',
    'Apakah saat ini Bapak/Ibu mengambil/menambah pembiayaan melalui utang pada bulan ini?',
    ['Ya', 'Tidak (Lanjutkan ke C12)'],
    false,
    { gen: (p) => p.utang, panel: false },
  ),
  multi(
    'utang_sumber',
    'C11. Sumber utang',
    'Dari mana sumbernya utang yang Bapak/Ibu telah ambil tersebut? Sumber Pembiayaan/Utang (Jawaban boleh lebih dari 1)',
    SUMBER_UTANG,
    { showIf: showIf(['utang', [0]]), gen: () => [2] },
  ),
  multi(
    'utang_jenis',
    'C11. Jenis utang',
    'Dalam bentuk apa utang yang Bapak/Ibu telah ambil tersebut? Jenis Pembiayaan/Utang (Jawaban boleh lebih dari 1)',
    JENIS_UTANG,
    { showIf: showIf(['utang', [0]]), gen: () => [1] },
  ),
  choice(
    'rencana_utang',
    'C12. Rencana mengambil utang',
    'Jika C11 menjawab "Tidak", kapan Bapak/Ibu memiliki rencana mengambil pembiayaan melalui utang/kredit ke depan?',
    [
      '3 bulan ke depan',
      '6 bulan ke depan',
      '12 bulan ke depan',
      'Lebih dari 12 bulan ke depan',
      'Belum ada rencana (Lanjut ke C5a)',
    ],
    false,
    { showIf: showIf(['utang', [1]]), gen: (p) => p.rencanaUtang, panel: false },
  ),
  multi(
    'rencana_utang_sumber',
    'C12. Sumber utang yang akan diambil',
    'Dari mana sumbernya pembiayaan/utang yang Bapak/Ibu akan ambil tersebut? (Jawaban boleh lebih dari 1)',
    SUMBER_UTANG,
    { showIf: showIf(['rencana_utang', [0, 1, 2, 3]]), gen: () => [0] },
  ),
  multi(
    'rencana_utang_jenis',
    'C12. Jenis utang yang akan diambil',
    'Dalam bentuk apa pembiayaan/utang yang Bapak/Ibu akan ambil tersebut? (Jawaban boleh lebih dari 1)',
    JENIS_UTANG,
    { showIf: showIf(['rencana_utang', [0, 1, 2, 3]]), gen: () => [0] },
  ),
  choice(
    'tabungan_berubah',
    'C5a. Perubahan jumlah tabungan',
    'Bagaimana perubahan jumlah tabungan Bapak/Ibu pada bulan ini dibandingkan dengan bulan sebelumnya? (Cek konsistensi dengan C5: bila porsi tabungan 0%, jawaban hanya tetap/berkurang)',
    ['Bertambah', 'Tetap/Tidak Berubah', 'Berkurang'],
    true,
    { gen: (p) => p.tabunganBerubah, section: 'Pendalaman Tabungan' },
  ),
];

const SK_PERSONAS = [
  {
    kerja: 'Guru SD negeri',
    bidang: 14,
    formal: 0,
    sk: {
      kegiatan_usaha: 1,
      penghasilan: 2,
      eksp_penghasilan: 1,
      lapker: 2,
      eksp_lapker: 1,
      durable: 1,
      wisata: 2,
      eksp_wisata: 1,
    },
    wisata: [0],
    rumah: 1,
    investasi: 1,
    utang: 1,
    rencanaUtang: 2,
    tabunganBerubah: 0,
    prop: [65, 10, 25],
    jk: 1,
    umur: 1,
    pendidikan: 2,
    pengeluaran: 3,
    anggota: 4,
  },
  {
    kerja: 'Pedagang pakaian di pasar',
    bidang: 6,
    formal: 1,
    sk: {
      kegiatan_usaha: 3,
      penghasilan: 3,
      eksp_penghasilan: 2,
      lapker: 3,
      eksp_lapker: 2,
      durable: 3,
      wisata: 2,
      eksp_wisata: 2,
    },
    wisata: [3],
    rumah: 2,
    investasi: 1,
    utang: 0,
    tabunganBerubah: 2,
    prop: [75, 20, 5],
    jk: 0,
    umur: 2,
    pendidikan: 0,
    pengeluaran: 2,
    anggota: 5,
  },
  {
    kerja: 'Karyawan perusahaan sawit',
    bidang: 0,
    formal: 0,
    sk: {
      kegiatan_usaha: 0,
      penghasilan: 1,
      eksp_penghasilan: 0,
      lapker: 1,
      eksp_lapker: 0,
      durable: 1,
      wisata: 1,
      eksp_wisata: 0,
    },
    wisata: [0, 1],
    rumah: 0,
    investasi: 3,
    utang: 1,
    rencanaUtang: 0,
    tabunganBerubah: 0,
    prop: [60, 15, 25],
    jk: 0,
    umur: 1,
    pendidikan: 1,
    pengeluaran: 5,
    anggota: 3,
  },
  {
    kerja: 'Ibu rumah tangga, suami pengemudi ojek daring',
    bidang: 17,
    formal: 1,
    sk: {
      kegiatan_usaha: 2,
      penghasilan: 4,
      eksp_penghasilan: 3,
      lapker: 4,
      eksp_lapker: 3,
      durable: 4,
      wisata: 3,
      eksp_wisata: 2,
    },
    wisata: [3],
    rumah: 3,
    investasi: 1,
    utang: 1,
    rencanaUtang: 4,
    tabunganBerubah: 2,
    prop: [85, 15, 0],
    jk: 1,
    umur: 2,
    pendidikan: 0,
    pengeluaran: 1,
    anggota: 6,
  },
];

function skPersonas() {
  return SK_PERSONAS.map((s, i) => {
    const pk = `r${i + 1}`;
    const o = riauPerson(`sk/${pk}`);
    const nama =
      s.jk === 1 && !/^(Siti|Nur|Ros|Yus|Lina|Erni|Fit|Mar|Desi|Wan|Sri|Jul)/.test(o.nama)
        ? ['Nurhayati', 'Rosmawati', 'Fitriani', 'Maryam'][i]
        : s.jk === 0 && /^(Siti|Nur|Ros|Yus|Lina|Erni|Fit|Mar|Desi|Wan|Sri|Jul)/.test(o.nama)
          ? ['Syahrul', 'Azwar', 'Ilham', 'Yusuf'][i]
          : o.nama;
    const kec = ['Tampan', 'Marpoyan Damai', 'Bukit Raya', 'Payung Sekaki'][i];
    const kel = ['Simpang Baru', 'Sidomulyo Timur', 'Simpang Tiga', 'Labuh Baru Barat'][i];
    return {
      key: pk,
      name: `${s.jk ? 'Bu' : 'Pak'} ${nama.split(' ')[0]}`,
      profile: `${s.kerja}, ${kec}, Pekanbaru; rumah tangga ${s.anggota} orang`,
      channel: i === 3 ? 'phone' : 'face_to_face',
      difficulty: [2, 3, 1, 2][i],
      ...s,
      investasi: s.investasi,
      identity: {
        nama,
        alamat: o.alamat.replace(o.kota, 'Pekanbaru'),
        desa: kel,
        kecamatan: kec,
        kabkota: 'Kota Pekanbaru',
        telepon: o.hp,
        ktp: `1471${String(hashDigits(pk + nama))
          .padStart(12, '0')
          .slice(0, 12)}`,
      },
      answers: {
        prop_konsumsi: { amount: s.prop[0], unit: '%', period: null },
        prop_cicilan: { amount: s.prop[1], unit: '%', period: null },
        prop_tabungan: { amount: s.prop[2], unit: '%', period: null },
      },
    };
  });
}
function hashDigits(s) {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1e12;
  return h;
}

export const KONSUMEN_SURVEYS = [
  { survey_key: 'spe', title: 'Survei Penjualan Eceran', questions: SPE, personas: spePersonas() },
  { survey_key: 'sk', title: 'Survei Konsumen', questions: SK, personas: skPersonas() },
];
