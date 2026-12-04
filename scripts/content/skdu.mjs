// SKDU Triwulan IV-2026: 10 kuesioner sektor (keputusan 4 Des: tiap sektor survei sendiri, seluruh pertanyaan).
// Bagian yang sama di semua sektor (identitas, IV, V, VI, IX, X, XI) ditulis sekali; bagian II dan III per sektor.
// Teks pertanyaan mengikuti kuesioner BI; persona, perusahaan, dan angka rekaan berlatar Riau.
import { choice, multi, NAIK_TETAP_TURUN, number, percent, riauPerson, showIf, text } from './lib.mjs';

const TW = 'Triwulan IV-2026 dibandingkan Triwulan III-2026';
const TW_EKSP = 'Perkiraan Triwulan I-2027 dibandingkan Triwulan IV-2026';
const BAIK = ['Lebih Baik', 'Tetap', 'Lebih Buruk'];
const NORMAL = ['Di atas Normal', 'Normal', 'Di bawah Normal'];
const JADWAL = ['Lebih Cepat', 'Normal', 'Lebih Lambat'];

// ---------- I. Informasi umum ----------

function informasiUmum(s) {
  const org = s.instansi ? 'Instansi/Lembaga' : 'perusahaan';
  const qs = [
    text('nama', `I.1 Nama ${org}`, `Nama ${org}`, { section: 'I. Informasi Umum' }),
    text('npwp', `I.2 NPWP ${org}`, `NPWP ${org}`),
    text('alamat', `I.3 Alamat ${org}`, `Alamat ${org}`),
    percent(
      'modal_asing',
      'I.4 Kepemilikan modal: asing',
      'Komposisi kepemilikan modal/saham: 1. Asing …%',
      0,
      { vol: 0 },
      { group: 'modal', gen: (p) => p.modalAsing ?? 0 },
    ),
    percent(
      'modal_domestik',
      'I.4 Kepemilikan modal: domestik',
      `Komposisi kepemilikan modal/saham: 2. Domestik …%${s.instansi ? ' (diisi 100% domestik)' : ''}`,
      100,
      { vol: 0 },
      { group: 'modal', gen: () => 100 },
    ),
    text('pejabat', 'I.5 Nama pejabat yang menjawab', 'Nama pejabat yang menjawab'),
    text('jabatan', 'I.6 Jabatan', 'Jabatan'),
    text('telepon', 'I.7 Nomor telepon', 'Nomor telepon'),
    text('faks', 'I.8 Nomor faksimili', 'Nomor faximili', { required: false }),
    text('email', 'I.9 Alamat email', 'Alamat email'),
    text(
      'produk',
      `I.10 ${s.produkLabel ?? 'Produk utama yang dihasilkan'}`,
      s.produkLabel ?? 'Produk utama yang dihasilkan',
    ),
    number(
      'pegawai',
      'I.11 Jumlah pegawai akhir 2025',
      'Jumlah pegawai pada akhir tahun 2025 (jumlah pegawai termasuk outsourcing, PKWT, dll)',
      s.pegawai,
      'orang',
      { round: 1, warn: 0.1, alert: 0.3, vol: 0.02 },
      { noPeriod: true },
    ),
    percent(
      'pegawai_tetap',
      'I.11 Komposisi karyawan tetap',
      'Jumlah pegawai pada akhir tahun 2025: komposisi karyawan tetap …%',
      70,
      { warnPP: 10, vol: 2 },
    ),
    number(
      'penjualan',
      `I.12 ${s.penjualanLabel ?? 'Total penjualan selama tahun 2025'}`,
      `${s.penjualanLabel ?? 'Total penjualan selama tahun 2025'} (Juta Rupiah)`,
      s.penjualan,
      'Rp juta',
      { round: 10, warn: 0.2, alert: 0.5, vol: 0.05 },
      { noPeriod: true },
    ),
  ];
  if (s.ekspor)
    qs.push(
      percent(
        'ekspor',
        'I.13 Persentase ekspor 2025',
        'Persentase nilai ekspor dari total penjualan tahun 2025',
        s.ekspor,
        { warnPP: 10, vol: 2 },
      ),
    );
  if (s.volumeProduksi) {
    qs.push(
      number(
        'volume_produksi',
        'I.14 Total volume produksi 2025',
        'Total volume produksi selama tahun 2025',
        s.volumeProduksi.base,
        s.volumeProduksi.unit,
        { round: s.volumeProduksi.round ?? 10, warn: 0.2, alert: 0.5, vol: 0.05 },
        { noPeriod: true },
      ),
      text('satuan_produksi', 'I.14 Satuan volume produksi', 'Satuan volume produksi', {
        sample: () => s.volumeProduksi.unit,
      }),
    );
  }
  return qs;
}

// ---------- II. Kondisi triwulan berjalan ----------

const ntt = (key, label, txt, extra = {}) =>
  choice(key, label, `${txt} (${TW})`, NAIK_TETAP_TURUN, true, { gen: 'real', ...extra });

function keuangan(no, org = 'perusahaan', extra = {}) {
  return [
    choice(
      'likuiditas',
      `II.${no} Kondisi keuangan: likuiditas`,
      `Kondisi keuangan ${org} berdasarkan likuiditas (${TW}). Likuiditas adalah kemampuan ${org} untuk menyelesaikan kewajiban jangka pendek (<1 tahun)`,
      extra.baik ?? BAIK,
      true,
      { gen: 'real' },
    ),
    choice(
      'rentabilitas',
      `II.${no + 1} Kondisi keuangan: rentabilitas`,
      `Kondisi keuangan ${org} berdasarkan rentabilitas (${TW}). Rentabilitas adalah kemampuan ${org} menghasilkan keuntungan dari kegiatan operasional${extra.rentabilitasNote ?? ''}`,
      extra.baik ?? BAIK,
      true,
      extra.rentabilitasTetap ? { gen: 1, strict: true } : { gen: 'real' },
    ),
  ];
}

function pembiayaan(no, org = 'perusahaan') {
  const t = `${org === 'perusahaan' ? 'Pembiayaan perusahaan' : `Pembiayaan ${org}`} pada periode ini bersumber dari:`;
  const g = { group: 'sumber_dana' };
  return [
    percent(
      'dana_internal',
      `II.${no}a Sumber pembiayaan: dana internal`,
      `${t} a. Dana internal ${org} …%`,
      70,
      { warnPP: 15, vol: 3 },
      g,
    ),
    percent(
      'dana_bank',
      `II.${no}b Sumber pembiayaan: bank domestik`,
      `${t} b. Bank domestik …%`,
      25,
      { warnPP: 15, vol: 3 },
      g,
    ),
    percent(
      'dana_uln',
      `II.${no}c Sumber pembiayaan: hutang luar negeri`,
      `${t} c. Hutang luar negeri …%`,
      0,
      { warnPP: 10, vol: 0 },
      { ...g, gen: (p) => p.uln ?? 0 },
    ),
    percent(
      'dana_saham',
      `II.${no}d Sumber pembiayaan: saham`,
      `${t} d. Saham …%`,
      0,
      { warnPP: 10, vol: 0 },
      { ...g, gen: (p) => p.saham ?? 0 },
    ),
    percent(
      'dana_lain',
      `II.${no}e Sumber pembiayaan: lainnya`,
      `${t} e. Lainnya …% sebutkan (contoh: obligasi, koperasi, dll). Total 100%`,
      5,
      { warnPP: 10, vol: 1 },
      g,
    ),
  ];
}

function aksesKredit(no, txt, extra = {}) {
  return [
    choice('akses_kredit', `II.${no} Akses kredit perbankan`, txt, ['Lebih mudah', 'Normal', 'Lebih sulit'], true, {
      gen: (p) => p.kredit ?? 1,
      ...extra,
    }),
    multi(
      'akses_sulit',
      `II.${no + 1} Penyebab akses kredit lebih sulit`,
      `Jika No ${no} dijawab "lebih sulit", apa faktor penyebabnya? (jawaban boleh lebih dari 1)`,
      ['Syarat rumit', 'Suku bunga tinggi', 'Ketersediaan jaminan', 'Batasan pagu kredit', 'Lainnya, sebutkan'],
      { showIf: showIf(['akses_kredit', [2]]) },
    ),
  ];
}

const kapasitas = (no, txt, base) => [
  percent(
    'kapasitas',
    `II.${no} Kapasitas produksi terpakai triwulan berjalan`,
    `Persentase kapasitas produksi terpakai triwulan berjalan. ${txt}`,
    base,
    { warnPP: 8, vol: 2 },
  ),
  percent(
    'kapasitas_normal',
    `II.${no + 1} Kapasitas produksi terpakai secara normal`,
    'Persentase kapasitas produksi terpakai secara normal. Kapasitas produksi terpakai dalam kondisi normal adalah kapasitas rata-rata ketika tidak ada gangguan produksi dan atau lonjakan permintaan',
    base + 5,
    { warnPP: 8, vol: 1 },
  ),
];
const KAP_PRODUKSI =
  'Kapasitas produksi terpakai adalah volume produksi riil dibagi dengan volume produksi maksimum yang mampu dihasilkan pada periode survei (jika data realisasi belum tersedia, silakan diisi dengan data estimasi)';
const NORMAL_NOTE =
  'Kondisi normal adalah kondisi ketika tidak terjadi lonjakan dan atau penurunan tajam pada triwulan yang bersangkutan';
const normalQ = (key, label, txt) =>
  choice(
    key,
    label,
    `Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), ${txt}. ${NORMAL_NOTE}`,
    NORMAL,
    true,
    { gen: 'real' },
  );
const jadwalQ = (key, label) =>
  choice(
    key,
    label,
    'Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier?',
    JADWAL,
    true,
    { gen: 1 },
  );

// ---------- III. Realisasi dan perkiraan ----------

/** One row of section III: realization and expectation, each with its main cause when it moved. */
function pair(key, no, label, causes, causeLabel) {
  const out = [
    choice(`${key}_real`, `III.${no} ${label} (realisasi)`, `${label} (${TW})`, NAIK_TETAP_TURUN, true, {
      gen: 'real',
      section: 'III',
    }),
  ];
  const cause = (k, when) =>
    choice(
      `${k}_sebab`,
      `III.${no} Penyebab utama (${when === 'real' ? 'realisasi' : 'perkiraan'})`,
      `Penyebab utama kenaikan/penurunan ${causeLabel ?? label.toLowerCase()} (pilih salah satu jawaban)`,
      causes,
      false,
      { showIf: showIf([k, [0, 2]]) },
    );
  if (causes) out.push(cause(`${key}_real`, 'real'));
  out.push(
    choice(`${key}_eksp`, `III.${no} ${label} (perkiraan)`, `${label} (${TW_EKSP})`, NAIK_TETAP_TURUN, true, {
      gen: 'eksp',
    }),
  );
  if (causes) out.push(cause(`${key}_eksp`, 'eksp'));
  return out;
}
const persediaan = (no, a, b) => [
  ...pair('persediaan_a', `${no}a`, `Volume persediaan: a. ${a}`).map((q) => ({
    ...q,
    text: q.text.replace(
      'Volume persediaan:',
      'Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan:',
    ),
  })),
  ...pair('persediaan_b', `${no}b`, `Volume persediaan: b. ${b}`).map((q) => ({
    ...q,
    text: q.text.replace(
      'Volume persediaan:',
      'Dibandingkan dengan kondisi biasanya (mengeluarkan faktor musiman), bagaimana volume persediaan:',
    ),
  })),
];
const investasi = (no) =>
  pair('investasi', no, 'Investasi').concat(
    text(
      'investasi_ket',
      `III.${no} Bentuk/alasan investasi`,
      'Jika terdapat kenaikan investasi sebutkan bentuk investasinya, jika terdapat penurunan mohon berikan alasannya (diinput pada bagian Pertanyaan Adhoc)',
      { showIf: showIf(['investasi_real', [0, 2]]), sample: (p) => p.investasi ?? 'Penambahan kendaraan operasional' },
    ),
  );

const JUAL = [
  'Permintaan dalam negeri',
  'Permintaan luar negeri',
  'Pangsa pasar',
  'Persaingan produk sejenis',
  'Harga barang',
  'Lainnya, sebutkan',
];
const HARGA = [
  'Biaya bahan baku/material',
  'Biaya tenaga kerja',
  'Biaya pemasaran/promosi',
  'Persaingan produk sejenis',
  'Distribusi',
  'Lainnya, sebutkan',
];
const PRODUKSI = [
  'Kapasitas penyimpanan',
  'Faktor musiman',
  'Biaya produksi',
  'Ketersediaan sarana produksi',
  'Lainnya, sebutkan',
];
const KARYAWAN_PROD = [
  'Investasi mesin/peralatan / perluasan kantor',
  'Aktivitas produksi',
  'Efisiensi proses kerja',
  'Faktor musiman',
  'Lainnya, sebutkan',
];
const JASA_VOL = [
  'Permintaan dalam negeri',
  'Permintaan luar negeri',
  'Faktor musiman',
  'Persaingan produk / jasa sejenis',
  'Kualitas produk / jasa',
  'Kegiatan promosi',
];
const JASA_PENDAPATAN = [
  'Permintaan dalam negeri',
  'Permintaan luar negeri',
  'Pangsa pasar',
  'Persaingan produk sejenis',
  'Harga / tarif jasa / suku bunga',
];
const JASA_TARIF = [
  'Biaya tenaga kerja',
  'Biaya operasional',
  'Biaya promosi / pemasaran',
  'Persaingan produk sejenis',
  'Tingkat suku bunga tabungan / deposito',
  'Lainnya, sebutkan',
];
const JASA_KARYAWAN = [
  'Investasi mesin/peralatan/teknologi baru',
  'Jenis produk meningkat',
  'Jumlah kantor cabang',
  'Faktor musiman',
  'Efisiensi proses kerja',
  'Lainnya, sebutkan',
];

// ---------- IV–XI: sama untuk semua sektor ----------

function bagianAkhir(s) {
  const org = s.instansi ? 'Instansi/Lembaga' : 'perusahaan';
  const usaha = s.instansi ? 'Kondisi belanja secara umum' : 'Kondisi kegiatan usaha secara umum';
  const qs = [
    choice(
      'yoy_usaha',
      `IV.1 ${usaha} (yoy)`,
      `${usaha} (Triwulan IV-2026 dibandingkan Triwulan IV-2025)`,
      NAIK_TETAP_TURUN,
      true,
      { gen: 'real', section: 'IV' },
    ),
    choice(
      'yoy_investasi',
      'IV.2 Investasi (yoy)',
      'Investasi (Triwulan IV-2026 dibandingkan Triwulan IV-2025)',
      NAIK_TETAP_TURUN,
      true,
      { gen: 'real' },
    ),
    percent(
      'inflasi_2026',
      'V.1 Perkiraan inflasi 2026',
      'Perkiraan Inflasi tahun 2026 (Inflasi adalah gejala kenaikan harga secara umum. Inflasi tahun 2023 sebesar 2,61% (yoy) dan inflasi tahun 2024 sebesar 1,57% (yoy). Inflasi yang ditetapkan pemerintah pada Asumsi Makro APBN 2025 sebesar 2,5% ±1 (yoy))',
      2.6,
      { warnPP: 1.5, round: 0.1, vol: 0.2 },
      { section: 'V' },
    ),
    choice(
      'upah_tren',
      'VI.1 Perkembangan upah',
      'Perkembangan rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026 jika dibandingkan semester II-2025?',
      NAIK_TETAP_TURUN,
      true,
      { gen: (p) => p.upahTren ?? 0, section: 'VI' },
    ),
    number(
      'upah_bawah',
      'VI.2a Upah level di bawah mandor',
      'Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? a. Level dibawah mandor/supervisor, Rp … / bulan',
      s.upah ?? 3800000,
      'Rp/bulan',
      { round: 50000, warn: 0.1, alert: 0.25, vol: 0.02 },
    ),
    number(
      'upah_mandor',
      'VI.2b Upah level setingkat mandor',
      'Berapakah estimasi rata-rata upah/gaji buruh/pegawai/pekerja pada semester I-2026? b. Level setingkat mandor/supervisor, Rp … / bulan',
      Math.round((s.upah ?? 3800000) * 1.5),
      'Rp/bulan',
      { round: 50000, warn: 0.1, alert: 0.25, vol: 0.02 },
    ),
    choice(
      'rencana_naik',
      'VI.2c Rencana kenaikan upah',
      'c. Rencana kenaikan upah/gaji semester II-2026?',
      ['Tidak Ada', 'Ada'],
      false,
      { gen: (p) => (p.rencanaNaik === false ? 0 : 1) },
    ),
    percent(
      'rencana_naik_pct',
      'VI.2c Besaran rencana kenaikan (%)',
      'Rencana kenaikan upah/gaji semester II-2026: Ada, yaitu … %',
      5,
      { warnPP: 3, round: 0.5, vol: 0.5 },
      { showIf: showIf(['rencana_naik', [1]]) },
    ),
    multi(
      'upah_faktor',
      'VI.3 Faktor kenaikan upah',
      `Faktor apa saja yang mempengaruhi kenaikan upah/gaji di ${org} Saudara? (jawaban boleh lebih dari 1)`,
      [
        'Kebijakan UMP',
        'Inflasi periode sebelumnya',
        'Perkiraan inflasi ke depan',
        'Produktivitas pekerja',
        'Kesepakatan dengan karyawan',
        'Prospek kegiatan usaha',
        'Lainnya, sebutkan',
      ],
      { gen: (p, r) => (r() < 0.5 ? [0, 1] : [0, 3]) },
    ),
    percent(
      'margin',
      'VI.4 Margin keuntungan',
      'Berapakah estimasi persentase margin keuntungan perusahaan pada semester I-2026?',
      s.instansi ? 0 : 14,
      { warnPP: 4, round: 0.5, vol: 1 },
    ),
    percent(
      'margin_min',
      'VI.5 Margin keuntungan minimum',
      'Berapakah estimasi persentase margin keuntungan minimum yang belum mengganggu kegiatan usaha Saudara pada semester I-2026?',
      s.instansi ? 0 : 8,
      { warnPP: 4, round: 0.5, vol: 0.5 },
    ),
  ];
  if (s.halal === 'bank') {
    qs.push(
      choice(
        'kategori_operasional',
        'IX.1 Kategori operasional',
        'Kategori Operasional Perusahaan?',
        ['Prinsip Syariah', 'Konvensional'],
        false,
        { gen: (p) => (p.syariah ? 0 : 1), section: 'IX' },
      ),
      multi(
        'syariah_bagian',
        'IX.2 Bagian prinsip syariah',
        'Jika ya, pada bagian apa prinsip syariah dilakukan? (dapat memilih lebih dari satu)',
        ['Penghimpunan Dana', 'Penyaluran Dana', 'Produk Jasa Perbankan Lainnya'],
        { showIf: showIf(['kategori_operasional', [0]]), gen: () => [0, 1] },
      ),
    );
  } else if (s.halal !== false) {
    const opts = s.instansi ? ['Ya', 'Tidak', 'Tidak Terkategori'] : ['Ya', 'Tidak'];
    qs.push(
      choice(
        'halal',
        'IX.1 Sertifikasi halal',
        `Apakah ${org} memiliki sertifikasi halal?${s.instansi ? ' (Diisi Tidak Terkategori)' : ''}`,
        opts,
        false,
        { gen: (p) => (s.instansi ? 2 : p.halal ? 0 : 1), section: 'IX' },
      ),
      multi(
        'halal_bagian',
        'IX.2 Bagian bersertifikat halal',
        'Jika ya, pada bagian apa sertifikasi halal yang dimiliki?',
        ['Input', 'Proses', 'Output'],
        { showIf: showIf(['halal', [0]]), gen: () => [2] },
      ),
    );
  }
  if (!s.instansi) qs.push(...permintaanPembiayaan());
  qs.push(
    number(
      'aset',
      'XI.1 Total aset 2025',
      `Total aset tahun 2025 (Juta Rupiah), tidak termasuk tempat dan bangunan usaha. Pertanyaan ini hanya ditanyakan apabila total ${s.instansi ? 'belanja' : 'penjualan'} tahun 2025 lebih kecil atau sama dengan Rp 15 miliar`,
      4500,
      'Rp juta',
      { round: 10, warn: 0.2, alert: 0.5, vol: 0.03 },
      { blank: true, noPeriod: true, section: 'XI', gen: (p) => p.aset },
    ),
  );
  qs.at(-1).validation.na = 'Tidak ditanyakan (lebih dari Rp15 miliar)';
  return qs;
}

function permintaanPembiayaan() {
  const SUMBER = [
    '[Internal Financing] Menjual aset tetap non-produktif',
    '[Internal Financing] Menerbitkan saham baru (rights issue)',
    '[Internal Financing] Dana sendiri (menggunakan laba ditahan)',
    '[Internal Financing] Pinjaman/utang dari perusahaan afiliasi/perusahaan induk',
    '[Perbankan UDN] Pemanfaatan fasilitas kelonggaran tarik yang masih dimiliki',
    '[Perbankan UDN] Menambah pinjaman ke perbankan dalam negeri',
    '[SBN UDN] Menerbitkan surat berharga dalam negeri (antara lain obligasi, sukuk, commercial paper, medium term notes, dsb.)',
    '[SBN ULN] Menerbitkan utang luar negeri (antara lain surat berharga dalam bentuk selain Rupiah dan surat berharga yang diterbitkan di dalam negeri dan dimiliki asing)',
    '[ULN] Mengajukan/menambah utang luar negeri',
    'Lainnya, yaitu …',
  ];
  return [
    choice(
      'butuh_dana',
      'X.1 Kebutuhan pembiayaan Triwulan IV-2026',
      'Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan IV-2026 jika dibandingkan dengan realisasi pembiayaan pada triwulan III-2026?',
      ['Naik', 'Tetap (lanjutkan ke No.6)', 'Turun (lanjutkan ke No.5)'],
      true,
      { gen: (p) => p.butuhDana ?? p.scenario.real, strict: true, section: 'X' },
    ),
    multi(
      'butuh_tujuan',
      'X.2 Tujuan penggunaan pembiayaan',
      'Jika 1 menjawab "Naik", sebutkan tujuan penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1)',
      [
        'Membayar kewajiban yang jatuh tempo',
        'Mendukung aktivitas operasional',
        'Mendukung pemulihan kegiatan perusahaan pasca penerapan new normal',
        'Mendukung aktivitas investasi',
        'Lainnya, yaitu …',
      ],
      { showIf: showIf(['butuh_dana', [0]]) },
    ),
    choice(
      'butuh_sumber',
      'X.3 Sumber pemenuhan pembiayaan',
      'Jika 1 menjawab "Naik", dari mana sumber pemenuhan pembiayaan tersebut?',
      SUMBER,
      false,
      { showIf: showIf(['butuh_dana', [0]]), gen: (p, r) => (r() < 0.5 ? 5 : 2) },
    ),
    multi(
      'butuh_alasan_sumber',
      'X.4 Alasan memilih sumber pembiayaan',
      'Terkait jawaban 3, sebutkan alasan Saudara memilih sumber pembiayaan tersebut. (Jawaban boleh lebih dari 1)',
      [
        'Biaya (suku bunga) yang lebih murah',
        'Kemudahan dan kecepatan perolehan dana',
        'Penurunan rating surat berharga perusahaan karena pandemi',
        'Optimalisasi fasilitas eksisting',
        'Menghindari risiko nilai tukar',
        'Lainnya, yaitu …',
      ],
      { showIf: showIf(['butuh_dana', [0]]), gen: (p, r) => (r() < 0.5 ? [0, 1] : [1]) },
    ),
    multi(
      'butuh_turun',
      'X.5 Alasan penurunan kebutuhan pembiayaan',
      'Jika 1 menjawab "Turun", sebutkan alasan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1)',
      [
        'Penundaan sejumlah rencana investasi',
        'Penurunan kegiatan operasional karena lemahnya permintaan domestik',
        'Penurunan kegiatan operasional karena lemahnya permintaan ekspor',
        'Penurunan permintaan karena turunnya harga komoditas dan/atau minyak',
        'Efisiensi suku bunga',
        'Lainnya, yaitu …',
      ],
      { showIf: showIf(['butuh_dana', [2]]) },
    ),
    choice(
      'butuh_dana_eksp',
      'X.6 Kebutuhan pembiayaan Triwulan I-2027',
      'Bagaimana kebutuhan pembiayaan perusahaan Saudara pada triwulan I-2027 jika dibandingkan dengan realisasi pembiayaan pada triwulan IV-2026?',
      ['Naik', 'Tetap', 'Turun (lanjutkan ke No.9)'],
      true,
      { gen: 'eksp', strict: true },
    ),
    multi(
      'eksp_tujuan',
      'X.7 Rencana penggunaan pembiayaan',
      'Jika 6 menjawab "Naik", sebutkan rencana penggunaan pembiayaan tersebut. (Jawaban boleh lebih dari 1)',
      [
        'Membayar kewajiban jatuh tempo yang tidak bisa di-rollover',
        'Mendukung aktivitas operasional',
        'Mendukung pemulihan permintaan ekspor dari mitra dagang',
        'Mendukung aktivitas investasi',
        'Lainnya, yaitu …',
      ],
      { showIf: showIf(['butuh_dana_eksp', [0]]) },
    ),
    multi(
      'eksp_sumber',
      'X.8 Rencana sumber pembiayaan',
      'Jika 6 menjawab "Naik", dari mana rencana sumber pemenuhan pembiayaan tersebut? (Jawaban boleh lebih dari 1)',
      SUMBER,
      { showIf: showIf(['butuh_dana_eksp', [0]]), gen: (p, r) => (r() < 0.5 ? [2, 5] : [5]) },
    ),
    multi(
      'eksp_turun',
      'X.9 Alasan prakiraan penurunan pembiayaan',
      'Jika 6 menjawab "Turun", sebutkan alasan prakiraan penurunan kebutuhan pembiayaan tersebut. (Jawaban boleh lebih dari 1)',
      [
        'Pesimisme akan peningkatan permintaan masyarakat',
        'Masih lemahnya permintaan dari mitra dagang',
        'Masih berlanjutnya penundaan sejumlah rencana investasi',
        'Harga komoditas dunia diperkirakan masih akan terus melemah',
        'Perubahan regulasi dalam mendapatkan dukungan pembiayaan',
        'Efisiensi biaya bunga',
        'Lainnya, yaitu …',
      ],
      { showIf: showIf(['butuh_dana_eksp', [2]]) },
    ),
    choice(
      'eksp_kapan',
      'X.10 Perkiraan pembiayaan meningkat kembali',
      'Jika 6 menjawab "Turun", kapan pembiayaan perusahaan Saudara diperkirakan akan meningkat?',
      [
        '3 bulan ke depan',
        '6 bulan ke depan',
        '12 bulan ke depan',
        'Lebih dari 12 bulan ke depan',
        'Belum ada rencana',
      ],
      false,
      { showIf: showIf(['butuh_dana_eksp', [2]]) },
    ),
  ];
}

// ---------- Sektor ----------

const usaha = (key = 'usaha', label = 'Kondisi kegiatan usaha secara umum') =>
  ntt(key, `II.1 ${label}`, label, { section: 'II', strict: true });

const SECTORS = [
  {
    key: 'pertanian',
    title: 'Pertanian, Peternakan, Kehutanan & Perikanan',
    pegawai: 180,
    penjualan: 42000,
    ekspor: 10,
    volumeProduksi: { base: 12000, unit: 'ton' },
    ii: () => [
      usaha(),
      ntt('pesanan', 'II.2 Volume total pesanan', 'Volume total pesanan'),
      ntt('pesanan_dn', 'II.2a Volume pesanan dalam negeri', 'a. Volume pesanan dari dalam negeri'),
      ntt('pesanan_ln', 'II.2b Volume pesanan luar negeri', 'b. Volume pesanan dari luar negeri'),
      normalQ(
        'normal_pesanan',
        'II.3a Volume total pesanan dibanding normal',
        'bagaimana kondisi perusahaan Saudara dilihat dari: a. Volume total pesanan',
      ),
      normalQ(
        'normal_pesanan_ln',
        'II.3b Volume pesanan luar negeri dibanding normal',
        'bagaimana kondisi perusahaan Saudara dilihat dari: b. Volume pesanan dari luar negeri',
      ),
      ...kapasitas(4, KAP_PRODUKSI, 72),
      ntt('jam_kerja', 'II.6 Rata-rata jam kerja', 'Rata-rata jam kerja'),
      ...keuangan(7),
      ...pembiayaan(9),
      ...aksesKredit(10, 'Menurut Saudara bagaimanakah akses kredit ke perbankan?'),
    ],
    iii: () => [
      ...pair('produksi', 1, 'Volume produksi', [
        'Kapasitas penyimpanan',
        'Luas dan produktifitas lahan',
        'Keberhasilan panen',
        'Faktor Musiman',
        'Ketersediaan sarana produksi',
        'Lainnya, sebutkan',
      ]),
      ...pair('nilai_jual', 2, 'Total nilai penjualan', JUAL),
      ...pair('harga', 3, 'Rata-rata harga jual', [
        'Biaya bahan baku/material',
        'Biaya tenaga kerja',
        'Biaya promosi/pemasaran',
        'Distribusi',
        'Lainnya, sebutkan',
      ]),
      ...investasi(4),
      ...pair(
        'karyawan',
        5,
        'Total Jumlah Karyawan',
        ['Investasi mesin/peralatan', 'Aktivitas produksi', 'Lahan/usaha', 'Faktor musiman', 'Lainnya, sebutkan'],
        'jumlah karyawan total',
      ),
      ...persediaan(6, 'Bahan baku (antara lain pupuk dan benih)', 'Barang jadi (hasil panen/kebun/hutan/perikanan)'),
    ],
    halal: true,
    firms: [
      ['PT Sawit Lestari Kampar', 'Kebun dan pabrik kelapa sawit (TBS dan CPO)', 'Kampar', 'Manajer Keuangan'],
      ['CV Ternak Mandiri Siak', 'Peternakan ayam ras pedaging', 'Siak', 'Pemilik'],
      ['Koperasi Nelayan Bengkalis Jaya', 'Ikan tangkap dan ikan asin', 'Bengkalis', 'Bendahara Koperasi'],
      ['PT Hutan Tanaman Pelalawan', 'Kayu akasia untuk bahan baku pulp', 'Pelalawan', 'Kepala Bagian Akuntansi'],
    ],
  },
  {
    key: 'pertambangan',
    title: 'Pertambangan & Penggalian',
    pegawai: 260,
    penjualan: 85000,
    ekspor: 15,
    volumeProduksi: { base: 450000, unit: 'm³', round: 100 },
    ii: () => [
      usaha(),
      ntt('pesanan', 'II.2 Volume total pesanan', 'Volume total pesanan'),
      ntt('pesanan_dn', 'II.2a Volume pesanan dalam negeri', 'a. Volume pesanan dari dalam negeri'),
      ntt('pesanan_ln', 'II.2b Volume pesanan luar negeri', 'b. Volume pesanan dari luar negeri'),
      normalQ(
        'normal_pesanan_ln',
        'II.3 Volume pesanan luar negeri dibanding normal',
        'bagaimana kondisi volume pesanan dari luar negeri',
      ),
      jadwalQ('jadwal_input', 'II.4 Penerimaan barang input dibanding jadwal'),
      ...kapasitas(5, KAP_PRODUKSI, 68),
      ...keuangan(7),
      ...pembiayaan(9),
      ...aksesKredit(
        10,
        'Menurut Saudara bagaimanakah akses kredit ke perbankan saat ini dibandingkan triwulan sebelumnya',
      ),
    ],
    iii: () => [
      ...pair('produksi', 1, 'Volume produksi', PRODUKSI),
      ...pair('nilai_jual', 2, 'Total nilai penjualan', JUAL),
      ...pair('harga', 3, 'Rata-rata harga jual', HARGA),
      ...pair('input_dn', 4, 'Volume pesanan barang input dari dalam negeri'),
      ...pair('input_ln', 5, 'Volume pesanan barang input dari luar negeri'),
      ...persediaan(
        6,
        'Material (antara lain kabel dan alat ukur)',
        'Barang jadi (hasil kegiatan penambangan dan/atau penggalian)',
      ),
      ...investasi(7),
      ...pair('karyawan', 8, 'Total Jumlah Karyawan', KARYAWAN_PROD, 'jumlah karyawan total'),
    ],
    halal: false,
    firms: [
      ['PT Duri Migas Servis', 'Jasa penunjang pengeboran minyak bumi', 'Bengkalis', 'Manajer Keuangan'],
      ['CV Batu Kampar Sejahtera', 'Galian pasir dan batu (sirtu)', 'Kampar', 'Direktur'],
      ['PT Bara Indragiri', 'Batu bara', 'Indragiri Hulu', 'Kepala Akuntansi'],
      ['PT Andesit Rokan', 'Batu andesit pecah', 'Rokan Hilir', 'Manajer Operasional'],
    ],
  },
  {
    key: 'industri',
    title: 'Industri Pengolahan',
    pegawai: 420,
    penjualan: 260000,
    ekspor: 35,
    volumeProduksi: { base: 95000, unit: 'ton' },
    ii: () => [
      usaha(),
      normalQ(
        'normal_pesanan_ln',
        'II.2 Volume pesanan luar negeri dibanding normal',
        'bagaimana kondisi volume pesanan dari luar negeri',
      ),
      ...kapasitas(3, KAP_PRODUKSI, 78),
      ...keuangan(5),
      ...pembiayaan(7),
      ...aksesKredit(
        8,
        'Menurut Saudara bagaimanakah akses kredit ke perbankan saat ini dibandingkan triwulan sebelumnya',
      ),
    ],
    iii: () => [
      ...pair('produksi', 1, 'Volume produksi', PRODUKSI),
      ...pair('nilai_jual', 2, 'Total nilai penjualan', JUAL),
      ...pair('harga', 3, 'Rata-rata harga jual', HARGA),
      ...persediaan(4, 'Bahan baku', 'Produk akhir / Barang jadi'),
      ...investasi(5),
      ...pair('karyawan', 6, 'Total Jumlah Karyawan', KARYAWAN_PROD, 'jumlah karyawan total'),
      ...pair('output_dn', '7a', 'Volume pesanan total barang output dari dalam negeri'),
      ...pair('output_ln', '7b', 'Volume pesanan total barang output dari luar negeri'),
      ...pair('input_dn', '8a', 'Volume pesanan barang input dari dalam negeri'),
      ...pair('input_ln', '8b', 'Volume pesanan barang input dari luar negeri'),
      choice(
        'jadwal_input_real',
        'III.9 Penerimaan barang input dibanding jadwal (realisasi)',
        `Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier? (${TW})`,
        JADWAL,
        true,
        { gen: 1 },
      ),
      choice(
        'jadwal_input_eksp',
        'III.9 Penerimaan barang input dibanding jadwal (perkiraan)',
        `Dibandingkan dengan jadwal seharusnya, bagaimana kondisi penerimaan barang input yang Saudara pesan dari supplier? (${TW_EKSP})`,
        JADWAL,
        true,
        { gen: 1 },
      ),
    ],
    halal: true,
    firms: [
      ['PT Minyak Nabati Dumai', 'Minyak goreng dan olein dari CPO', 'Dumai', 'Manajer Keuangan'],
      ['PT Karet Remah Siak', 'Karet remah (crumb rubber) SIR 20', 'Siak', 'Kepala Akuntansi'],
      ['CV Roti Melayu Pekanbaru', 'Roti dan kue kering', 'Pekanbaru', 'Pemilik'],
      ['PT Kertas Kampar Indah', 'Kertas kemasan dan karton', 'Kampar', 'Controller'],
    ],
  },
  {
    key: 'listrik',
    title: 'Listrik, Gas dan Air Bersih',
    pegawai: 150,
    penjualan: 120000,
    ekspor: 0,
    volumeProduksi: { base: 380, unit: 'GWh' },
    ii: () => [
      usaha(),
      ntt('permintaan', 'II.2 Volume total permintaan', 'Volume total permintaan'),
      ntt('permintaan_dn', 'II.2a Volume permintaan dalam negeri', 'a. Volume permintaan dari dalam negeri'),
      ntt('permintaan_ln', 'II.2b Volume permintaan luar negeri', 'b. Volume permintaan dari luar negeri'),
      normalQ(
        'normal_permintaan_ln',
        'II.3 Volume permintaan luar negeri dibanding normal',
        'bagaimana kondisi volume permintaan dari luar negeri',
      ),
      jadwalQ('jadwal_input', 'II.4 Penerimaan barang input dibanding jadwal'),
      ...kapasitas(
        5,
        'Kapasitas produksi terpakai (Sektor Listrik) adalah volume beban yang terhubung dibagi dengan volume kapasitas terpasang tenaga listrik pada periode survei; (Sektor Gas dan Air) volume produksi riil dibagi dengan volume produksi maksimum yang mampu dihasilkan pada periode survei (jika data realisasi belum tersedia, silakan diisi dengan data estimasi)',
        74,
      ),
      ...keuangan(7),
      ...pembiayaan(9),
      ...aksesKredit(10, 'Menurut Saudara bagaimanakah akses kredit ke perbankan'),
    ],
    iii: () => [
      ...pair('produksi', 1, 'Volume produksi', PRODUKSI),
      ...pair('nilai_jual', 2, 'Total nilai penjualan', JUAL),
      ...pair('harga', 3, 'Rata-rata harga jual', HARGA),
      ...pair('input_dn', 4, 'Volume pesanan barang input dari dalam negeri'),
      ...pair('input_ln', 5, 'Volume pesanan barang input dari luar negeri'),
      ...persediaan(6, 'Material (antara lain bahan bakar dan alat ukur)', 'Produk akhir / Barang jadi'),
      ...investasi(7),
      ...pair('karyawan', 8, 'Total Jumlah Karyawan', KARYAWAN_PROD, 'jumlah karyawan total'),
    ],
    halal: true,
    firms: [
      ['PT Energi Gas Riau', 'Pembangkit listrik tenaga mesin gas (IPP)', 'Pekanbaru', 'Manajer Keuangan'],
      ['Perumda Air Minum Tirta Siak', 'Air bersih perpipaan', 'Siak', 'Kepala Bagian Keuangan'],
      ['PT Surya Terang Pelalawan', 'Listrik tenaga surya untuk kawasan industri', 'Pelalawan', 'Direktur'],
      ['PT Gas Kota Dumai', 'Distribusi gas bumi untuk rumah tangga dan industri', 'Dumai', 'Kepala Akuntansi'],
    ],
  },
  {
    key: 'bangunan',
    title: 'Bangunan',
    pegawai: 140,
    penjualan: 98000,
    penjualanLabel: 'Total penjualan/nilai kontrak selama tahun 2025',
    ii: () => [
      usaha(),
      normalQ(
        'normal_kontrak',
        'II.2 Volume kontrak dibanding normal',
        'bagaimana kondisi volume kontrak perusahaan Saudara',
      ),
      ntt('input', 'II.3 Volume pesanan barang input', 'Volume pesanan barang input'),
      ntt(
        'kapasitas_teknis',
        'II.4 Kapasitas teknis rata-rata',
        'Kapasitas teknis rata-rata. Kapasitas teknis dilihat dari jumlah dan kualitas perlengkapan sehubungan dengan perkiraan permintaan pada 12 bulan mendatang',
      ),
      ntt('aktivitas', 'II.5 Volume aktivitas bisnis', 'Volume aktivitas bisnis perusahaan Saudara'),
      number(
        'waktu_operasi',
        'II.6 Waktu operasi kerja',
        'Waktu operasi kerja untuk pekerjaan yang ditangani & kontrak (bulan)',
        8,
        'bulan',
        { round: 1, warn: 0.3, alert: 0.6, vol: 0.1 },
        { noPeriod: true },
      ),
      ntt('jam_kerja', 'II.7 Rata-rata jam kerja', 'Rata-rata jam kerja'),
      ...keuangan(8),
      ...pembiayaan(10),
      ...aksesKredit(
        11,
        'Menurut Saudara bagaimanakah akses kredit ke perbankan saat ini dibandingkan triwulan sebelumnya',
      ),
    ],
    iii: () => [
      ...pair('kontrak', 1, 'Nilai kontrak/pendapatan usaha/penjualan bangunan', [
        'Permintaan dalam negeri',
        'Permintaan luar negeri',
        'Pangsa pasar',
        'Kualitas barang/jasa',
        'Kegiatan promosi',
        'Lainnya, sebutkan',
      ]),
      ...pair('harga_borongan', 2, 'Rata-rata harga borongan', [
        'Biaya bahan baku/material',
        'Biaya tenaga kerja',
        'Biaya peralatan',
        'Biaya promosi/pemasaran',
        'Persaingan usaha',
        'Lainnya, sebutkan',
      ]),
      ...pair('volume_kontrak', 3, 'Volume kontrak/total order'),
      ...persediaan(4, 'Bahan baku', 'Produk akhir / Barang jadi'),
      ...investasi(5),
      ...pair(
        'karyawan',
        6,
        'Total Jumlah Karyawan',
        [
          'Investasi mesin/peralatan',
          'Aktivitas proyek konstruksi',
          'Faktor musiman (tibanya masa pensiun)',
          'Efisiensi proses kerja',
          'Lainnya, sebutkan',
        ],
        'jumlah karyawan total',
      ),
    ],
    halal: true,
    firms: [
      ['PT Jalan Lintas Riau', 'Konstruksi jalan dan jembatan', 'Pekanbaru', 'Manajer Keuangan'],
      ['CV Bangun Gedung Siak', 'Konstruksi gedung sekolah dan kantor', 'Siak', 'Direktur'],
      ['PT Beton Kampar Perkasa', 'Pekerjaan sipil dan drainase', 'Kampar', 'Kepala Akuntansi'],
      ['CV Rumah Idaman Dumai', 'Pembangunan rumah tinggal', 'Dumai', 'Pemilik'],
    ],
  },
  {
    key: 'perdagangan',
    title: 'Perdagangan Besar & Eceran dan Reparasi Mobil & Motor',
    pegawai: 95,
    penjualan: 64000,
    ekspor: 0,
    ii: () => [
      usaha(),
      ntt('pesanan', 'II.2 Volume total pesanan', 'Volume total pesanan'),
      ntt('pesanan_dn', 'II.2a Volume pesanan dalam negeri', 'a. Volume pesanan dari dalam negeri'),
      ntt('pesanan_ln', 'II.2b Volume pesanan luar negeri', 'b. Volume pesanan dari luar negeri'),
      ntt(
        'kapasitas_usaha',
        'II.3 Kapasitas usaha',
        'Kapasitas usaha. Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan perusahaan',
      ),
      ntt('daya_saing', 'II.4 Daya saing', 'Daya saing'),
      ntt('jam_kerja', 'II.5 Rata-rata jam kerja', 'Rata-rata jam kerja'),
      ...keuangan(6),
      ...pembiayaan(8),
      ...aksesKredit(9, 'Menurut Saudara bagaimanakah akses kredit ke perbankan'),
    ],
    iii: () => [
      ...pair('volume_jual', 1, 'Volume penjualan', [
        'Kapasitas penyimpanan',
        'Faktor musiman',
        'Harga pembelian barang/jasa',
        'Jenis barang/jasa',
        'Ketersediaan bahan baku/antara',
        'Lainnya, sebutkan',
      ]),
      ...pair('nilai_jual', 2, 'Total nilai penjualan/permintaan', [
        'Permintaan dalam negeri',
        'Permintaan luar negeri',
        'Pangsa pasar',
        'Persaingan produk sejenis',
        'Harga barang',
        'Pemasaran/promosi',
        'Lainnya, sebutkan',
      ]),
      ...pair('harga', 3, 'Rata-rata harga jual produk', [
        'Biaya bahan baku/material',
        'Biaya tenaga kerja',
        'Biaya promosi / pemasaran',
        'Persaingan produk sejenis',
        'Distribusi',
        'Lainnya, sebutkan',
      ]),
      ...pair('pemasok_dn', '4a', 'Volume pesanan dari pemasok: a. Dalam negeri'),
      ...pair('pemasok_ln', '4b', 'Volume pesanan dari pemasok: b. Luar negeri'),
      ...persediaan(5, 'Bahan baku', 'Produk akhir / Barang jadi'),
      ...investasi(6),
      ...pair(
        'karyawan',
        7,
        'Total Jumlah Karyawan',
        [
          'Investasi mesin/peralatan',
          'Aktivitas produksi',
          'Jumlah cabang/outlet/toko',
          'Efisiensi proses kerja',
          'Lainnya',
        ],
        'jumlah karyawan total',
      ),
    ],
    halal: true,
    firms: [
      ['PT Sembako Melayu Distribusi', 'Distribusi beras, gula, dan minyak goreng', 'Pekanbaru', 'Manajer Keuangan'],
      ['CV Motor Jaya Dumai', 'Dealer dan bengkel sepeda motor', 'Dumai', 'Kepala Cabang'],
      ['UD Bangunan Sentosa', 'Toko bahan bangunan', 'Kampar', 'Pemilik'],
      ['PT Mart Lancang Kuning', 'Jaringan minimarket lokal', 'Pekanbaru', 'Kepala Bagian Akuntansi'],
    ],
  },
  {
    key: 'jasa',
    title: 'Hotel, Restoran, Transportasi-Komunikasi dan Jasa',
    pegawai: 120,
    penjualan: 36000,
    produkLabel: 'Barang / jasa utama yang dihasilkan',
    penjualanLabel: 'Total pendapatan operasional selama tahun 2025',
    ii: jasaII,
    iii: () =>
      jasaIII({
        vol: 'Volume penjualan / permintaan produk / jasa',
        pendapatan: 'Nilai pendapatan operasional / penjualan',
        tarif: 'Rata-rata tarif jasa/suku bunga kredit',
      }),
    halal: true,
    firms: [
      ['PT Hotel Bandar Pekanbaru', 'Jasa akomodasi hotel bintang 3', 'Pekanbaru', 'Financial Controller'],
      ['CV Rumah Makan Selera Riau', 'Restoran masakan Melayu', 'Pekanbaru', 'Pemilik'],
      ['PT Ekspedisi Lintas Sumatera', 'Angkutan barang dan logistik', 'Dumai', 'Manajer Keuangan'],
      ['PT Bus Antar Kota Siak', 'Angkutan penumpang antarkota', 'Siak', 'Kepala Administrasi'],
    ],
  },
  {
    key: 'pemerintahan',
    title: 'Administrasi Pemerintahan',
    instansi: true,
    pegawai: 310,
    penjualan: 450000,
    produkLabel: 'Bidang kegiatan utama Instansi/Lembaga',
    penjualanLabel: 'Total realisasi belanja selama tahun 2025',
    ii: () => [
      usaha('usaha', 'Kondisi belanja secara umum'),
      percent(
        'kapasitas_usaha',
        'II.2 Persentase kapasitas usaha terpakai',
        'Persentase kapasitas usaha terpakai (diisi tetap). Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan Instansi/Lembaga',
        100,
        { warnPP: 5, vol: 0 },
        { gen: () => 100 },
      ),
      ntt('jam_kerja', 'II.3 Rata-rata jam kerja', 'Rata-rata jam kerja'),
      ...keuangan(4, 'Instansi/Lembaga', {
        baik: ['Baik', 'Tetap', 'Buruk'],
        rentabilitasTetap: true,
        rentabilitasNote: ' (Diisi tetap, karena tidak menghasilkan keuntungan)',
      }),
      ...pembiayaan(6, 'Instansi/Lembaga'),
      ...aksesKredit(
        7,
        'Menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan (diisi normal, jika tidak terdapat pembiayaan dari perbankan)',
        { gen: 1 },
      ),
    ],
    iii: () => [
      ...pair(
        'volume',
        1,
        'Volume penjualan / permintaan produk / jasa (diisi tetap)',
        JASA_VOL,
        'volume permintaan produk/jasa',
      ).map((q) => (q.gen === 'real' || q.gen === 'eksp' ? { ...q, gen: 1, strict: true } : q)),
      ...pair(
        'belanja',
        2,
        'Nilai belanja Instansi/Lembaga',
        [...JASA_PENDAPATAN, 'Lainnya, sebutkan'],
        'nilai pendapatan/belanja (wajib pilih Lainnya dan sebutkan)',
      ).map((q) =>
        q.key.endsWith('_sebab') ? { ...q, gen: 5, otherText: 'Realisasi anggaran kegiatan sesuai DPA' } : q,
      ),
      ...pair('tarif', 3, 'Rata-rata tarif/cukai/pajak', JASA_TARIF, 'rata-rata tarif/cukai/pajak'),
      ...investasi(4),
      ...pair('karyawan', 5, 'Total Jumlah Pegawai', JASA_KARYAWAN, 'jumlah karyawan total'),
    ],
    halal: true,
    firms: [
      [
        'Dinas Pekerjaan Umum Kota Pekanbaru (rekaan)',
        'Pembangunan dan pemeliharaan infrastruktur kota',
        'Pekanbaru',
        'Sekretaris Dinas',
      ],
      [
        'Badan Pendapatan Daerah Kabupaten Siak (rekaan)',
        'Pengelolaan pendapatan daerah',
        'Siak',
        'Kepala Subbagian Keuangan',
      ],
      ['RSUD Kabupaten Kampar (rekaan)', 'Pelayanan kesehatan rumah sakit daerah', 'Kampar', 'Kepala Bagian Keuangan'],
      ['Dinas Pendidikan Kota Dumai (rekaan)', 'Penyelenggaraan pendidikan dasar', 'Dumai', 'Bendahara Pengeluaran'],
    ],
  },
  {
    key: 'realestate',
    title: 'Real Estate dan Jasa Perusahaan',
    pegawai: 60,
    penjualan: 28000,
    ii: () =>
      jasaII({
        akses:
          'Untuk responden selain sektor perbankan, menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan',
      }),
    iii: () =>
      jasaIII({
        vol: 'Volume permintaan produk / jasa',
        volCauses: [
          'Permintaan dalam negeri',
          'Permintaan luar negeri',
          'Pangsa pasar',
          'Persaingan produk / jasa sejenis',
          'Kualitas produk / jasa',
          'Kegiatan promosi',
        ],
        pendapatan: 'Nilai pendapatan operasional / pendapatan usaha',
        tarif: 'Rata-rata tarif jasa/suku bunga kredit',
      }),
    halal: true,
    firms: [
      ['PT Griya Lancang Kuning', 'Pengembangan perumahan', 'Pekanbaru', 'Manajer Keuangan'],
      ['CV Sewa Alat Berat Kampar', 'Penyewaan alat berat', 'Kampar', 'Pemilik'],
      ['PT Konsultan Teknik Riau', 'Jasa konsultansi teknik', 'Pekanbaru', 'Direktur'],
      ['PT Agen Properti Siak', 'Jasa agen dan pengelolaan properti', 'Siak', 'Kepala Administrasi'],
    ],
  },
  {
    key: 'bank',
    title: 'Bank dan Lembaga Keuangan',
    pegawai: 85,
    penjualan: 310000,
    penjualanLabel: 'Total pembiayaan yang disalurkan selama tahun 2025',
    ii: () =>
      jasaII({
        akses:
          'Untuk responden selain sektor perbankan, menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan',
      }),
    iii: () =>
      jasaIII({
        vol: 'Volume permintaan produk / jasa',
        volCauses: [
          'Permintaan dalam negeri',
          'Permintaan luar negeri',
          'Pangsa pasar',
          'Persaingan produk / jasa sejenis',
          'Kualitas produk / jasa',
          'Kegiatan promosi',
        ],
        pendapatan: 'Nilai pendapatan operasional / pendapatan usaha',
        tarif: 'Rata-rata tarif jasa/suku bunga kredit',
      }),
    halal: 'bank',
    firms: [
      ['PT BPR Bandar Riau', 'Kredit modal kerja UMKM dan tabungan', 'Pekanbaru', 'Direktur Kepatuhan'],
      ['PT BPRS Siak Amanah', 'Pembiayaan syariah dan tabungan', 'Siak', 'Kepala Bagian Keuangan'],
      ['Koperasi Simpan Pinjam Kampar Makmur', 'Simpan pinjam anggota', 'Kampar', 'Bendahara'],
      ['PT Multifinance Dumai Sejahtera', 'Pembiayaan kendaraan bermotor', 'Dumai', 'Branch Manager'],
    ],
  },
];

function jasaII(o = {}) {
  return [
    usaha(),
    percent(
      'kapasitas_usaha',
      'II.2 Persentase kapasitas usaha terpakai',
      'Persentase kapasitas usaha terpakai. Kapasitas usaha adalah skala usaha/jaringan/distribusi/layanan perusahaan',
      70,
      { warnPP: 8, vol: 2 },
    ),
    ntt('jam_kerja', 'II.3 Rata-rata jam kerja', 'Rata-rata jam kerja'),
    ...keuangan(4),
    ...pembiayaan(6),
    ...aksesKredit(7, o.akses ?? 'Menurut Saudara bagaimanakah akses terhadap pembiayaan dari perbankan'),
  ];
}
function jasaIII(o) {
  return [
    ...pair('volume', 1, o.vol, o.volCauses ?? JASA_VOL, 'volume permintaan produk/jasa'),
    ...pair('pendapatan', 2, o.pendapatan, JASA_PENDAPATAN, 'nilai pendapatan operasional/pendapatan usaha'),
    ...pair('tarif', 3, o.tarif, JASA_TARIF, 'rata-rata tarif/suku bunga kredit'),
    ...investasi(4),
    ...pair('karyawan', 5, 'Total Jumlah Karyawan', JASA_KARYAWAN, 'jumlah karyawan total'),
  ];
}

// ---------- Persona ----------

/** Four personas per sector: rising, steady, falling (hard), and mixed. */
const SCENARIOS = [
  { real: 0, eksp: 0, difficulty: 2, channel: 'face_to_face', kredit: 1, butuhDana: 0, halal: true, rencanaNaik: true },
  { real: 1, eksp: 0, difficulty: 1, channel: 'face_to_face', kredit: 0, halal: false, rencanaNaik: true },
  {
    real: 2,
    eksp: 1,
    difficulty: 3,
    channel: 'phone',
    kredit: 2,
    butuhDana: 2,
    halal: false,
    rencanaNaik: false,
    upahTren: 1,
  },
  { real: 0, eksp: 2, difficulty: 2, channel: 'phone', kredit: 1, halal: true, rencanaNaik: true },
];
const SIKAP = [
  'menjawab lugas dan membawa laporan keuangan',
  'ramah tetapi sering bercerita panjang',
  'sibuk, menjawab cepat dan kadang menebak angka',
  'teliti, minta pertanyaan diulang bila istilahnya teknis',
];

function personas(s) {
  return s.firms.map(([firma, produk, kota, jabatan], i) => {
    const pk = `r${i + 1}`;
    const sc = SCENARIOS[i];
    const o = riauPerson(`skdu-${s.key}/${pk}`);
    const domain = firma
      .toLowerCase()
      .replace(/\(rekaan\)|pt |cv |ud |perumda /g, '')
      .replace(/[^a-z]+/g, '')
      .slice(0, 14);
    // r2 is a small firm (sales up to Rp15 miliar), so section XI (aset) is actually asked of one persona.
    const penjualan = i === 1 ? 12500 : Math.round(s.penjualan * (0.6 + i * 0.25));
    return {
      key: pk,
      name: `${o.panggilan} (${firma.replace(' (rekaan)', '')})`,
      profile: `${jabatan} ${firma} (fiktif), ${produk.toLowerCase()} di ${kota}; ${SIKAP[i]}`,
      channel: sc.channel,
      difficulty: sc.difficulty,
      scenario: { real: sc.real, eksp: sc.eksp },
      kredit: sc.kredit,
      butuhDana: sc.butuhDana,
      halal: sc.halal,
      rencanaNaik: sc.rencanaNaik,
      upahTren: sc.upahTren,
      syariah: i === 1,
      modalAsing: i === 0 && !s.instansi ? 20 : 0,
      aset: penjualan <= 15000 ? undefined : null,
      identity: {
        nama: firma,
        npwp: o.npwp,
        alamat: o.alamat.replace(o.kota, kota),
        pejabat: o.nama,
        jabatan,
        telepon: o.telp,
        faks: i % 2 ? '-' : o.telp.replace(/\d$/, '9'),
        email: `keuangan@${domain || 'usaha'}.co.id`,
        produk,
      },
      answers: {
        penjualan: { amount: penjualan, unit: 'Rp juta', period: null },
        ...(penjualan > 15000 ? { aset: { na: true } } : {}),
      },
    };
  });
}

export const SKDU_META = {
  group: 'SKDU',
  freq: 'Triwulanan',
  period: 'Triwulan IV 2026',
  prev_label: 'triwulan lalu',
  current_label: 'triwulan ini',
  periods: ['triwulan ini', 'triwulan lalu'],
  objective:
    'Survei ini dilakukan setiap triwulan oleh Bank Indonesia untuk mengetahui indikasi perkembangan ekonomi di sektor riil.',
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
    'Bedakan perbandingan qtq (triwulan lalu) dan yoy (triwulan yang sama tahun lalu)',
    '"Kondisi normal" berarti kondisi usaha rata-rata, bukan triwulan lalu',
    'Pertanyaan bersyarat ("Jika … dijawab …") hanya ditanyakan bila syaratnya terpenuhi',
  ],
  risks: [
    'Narasumber bukan pengambil keputusan',
    'Data tenaga kerja termasuk outsourcing',
    'Perusahaan merger atau tutup',
  ],
  checklist: [['Enumerator', 'Mewawancarai pejabat yang memahami kondisi usaha (keuangan atau operasional)']],
  groups: [
    { id: 'modal', label: 'Komposisi kepemilikan modal (total 100%)' },
    { id: 'sumber_dana', label: 'Sumber pembiayaan (total 100%)' },
  ],
  panel: true,
  reason_any_change: false,
};

export const SKDU = SECTORS.map((s) => ({
  survey_key: `skdu-${s.key}`,
  title: `SKDU ${s.title}`,
  meta: { ...SKDU_META, respondent_type: s.instansi ? 'Instansi pemerintah' : `Perusahaan sektor ${s.title}` },
  questions: [...informasiUmum(s), ...s.ii(), ...s.iii(), ...bagianAkhir(s)],
  personas: personas(s),
}));
