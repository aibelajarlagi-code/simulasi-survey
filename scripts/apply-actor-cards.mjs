#!/usr/bin/env node
// Menyamakan persona di seed/ dengan kartu aktor responden ("Skenario roleplay Simulasi Wawancara", 16 Okt,
// keputusan 4 Nov): nama, profil, saluran, kunci jawaban, dan riwayat periode lalu. Persona tanpa aktor
// dijadikan cadangan agar rencana tim bisa dikonfirmasi. Jalankan setelah scripts/build-content.mjs.
//   node scripts/apply-actor-cards.mjs
// Nomor jawaban = nomor pertanyaan di aplikasi. `prev` = nilai periode lalu (riwayat aplikasi); tanpa `prev`,
// riwayat dibuat sama dengan jawaban agar tidak muncul anomali yang tidak ada di kartu.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'seed');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const writeJson = (p, v) => writeFileSync(join(root, p), JSON.stringify(v, null, 2) + '\n');

/** Not sold / no such type: "Tidak tersedia", no history. */
const NA = { na: true };
const v = (amount, prev) => ({ amount, prev });

// Instruments whose personas follow the cards (SHPR Sekunder sejak 5 Nov malam, untuk Tim 13). Keputusan 4 Nov (pembagian 12 tim): P3 dipakai untuk PIHPS Pedagang Besar dan Data Pasokan, dan
// responden tambahan (PB/Pasokan r2, SPE r4, SK r4, SHPR Primer r3) dibuat agar setiap enumerator punya
// responden. Responden tambahan belum ada di PDF kartu; `clarifications` mereka tercetak di cadangan kertas.
const CARDS = {
  'pihps-trad': {
    r1: {
      name: 'Bu Sari',
      profile: 'Pedagang eceran cabai dan bawang (panel), ramai pembeli, menjawab sambil melayani',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        11: v(38000, 38000),
        12: v(36000, 36000),
        13: v(45000, 44000),
        14: v(42000, 41000),
        15: v(40000, 40000),
        16: v(55000, 46000),
      },
      rest: NA,
    },
    r2: {
      name: 'Pak Joko',
      profile: 'Pedagang eceran sembako, menjual dalam karung, butiran, dan pouch',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(14500, 14500),
        2: v(13800, 13800),
        3: v(16000, 15800),
        4: v(15200, 15200),
        5: v(12800, 12800),
        6: v(12200, 12200),
        10: v(30000, 29000),
        17: v(17000, 17000),
        18: v(19000, 19000),
        19: v(18500, 18500),
        20: { na: true, prev: 17500 },
        21: v(18500, 18500),
      },
      rest: NA,
    },
  },
  'pihps-pb': {
    r1: {
      name: 'Haji Darmo',
      profile: 'Pedagang besar (perkulakan) bawang dan cabai di pasar induk; memasok pasar utama dan dua pasar lain',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: 'Perkulakan',
        12: v(32000),
        13: v(30000),
        14: v(38000),
        15: v(36000),
        16: v(33000),
        17: v(47000),
      },
      rest: NA,
      clarifications: {
        jebakan:
          'Menyebut harga grosir per kuintal (bawang merah "Rp3,2 juta per kuintal"). Enumerator memilih satuan kuintal atau mengonversi ke per kg.',
      },
    },
    r2: {
      name: 'Koh Liong',
      profile:
        'Distributor beras dan gula pasir curah di pasar induk beras (fiktif); terbiasa menyebut harga per karung',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: 'Distributor',
        2: v(12300, 12200),
        3: v(11700, 11700),
        4: v(14200, 14000),
        5: v(13600, 13500),
        6: v(10900, 10800),
        7: v(10400, 10400),
        21: v(16700, 16500),
      },
      rest: NA,
      clarifications: {
        jebakan:
          'Menyebut harga beras per karung 50 kg (medium Rp615.000/karung = Rp12.300/kg). Harga per kg baru disebut bila ditanya satuannya. Bila ditanya "masih sama kayak minggu lalu?", jawab "iya" untuk beras super I, padahal naik Rp200.',
        tidak_jual: 'Daging, ayam, telur, bawang, cabai, minyak, dan gula premium tidak dijual: dikosongkan, bukan 0.',
      },
    },
  },
  'pihps-pasokan': {
    r1: {
      name: 'Haji Darmo',
      profile:
        'Pedagang besar bawang dan cabai di pasar induk; pasokan dihitung Kamis minggu lalu sampai Rabu, ke pasar utama',
      channel: 'face_to_face',
      difficulty: 3,
      answers: {
        10: v(60, 50),
        11: v(25),
        12: v(18),
        13: v(22),
        14: v(12),
        15: v(30, 38),
      },
      rest: NA,
      clarifications: {
        penyebab_pasokan:
          'Bawang merah naik karena panen raya; cabai rawit turun karena hujan di sentra produksi (hanya disebut bila ditanya).',
        jebakan:
          'Menyebut pasokan per hari ("sehari 12 kuintal") bila periode Kamis–Rabu tidak ditegaskan, atau dalam ton/karung (1 karung ±50 kg). Menyebut total 85 kuintal bawang merah ke semua pasar; 60 kuintal untuk pasar utama keluar bila ditanya porsinya.',
      },
    },
    r2: {
      name: 'Koh Liong',
      profile: 'Distributor beras dan gula pasir curah di pasar induk beras (fiktif); mencatat bongkar muat per truk',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(40, 40),
        2: v(35, 35),
        3: v(180, 210),
        4: v(120, 120),
        5: v(60, 60),
        6: v(45, 45),
        18: v(50, 50),
      },
      rest: NA,
      clarifications: {
        penyebab_pasokan:
          'Beras medium turun karena kiriman dari Jawa Tengah tertahan banjir di jalur pantura (hanya disebut bila ditanya).',
        jebakan:
          'Menyebut pasokan dalam truk ("enam truk, satu truk 3 ton") untuk beras medium: 18 ton = 180 kuintal. Bila periode tidak ditegaskan, menyebut angka bulan lalu.',
      },
    },
  },
  sph: {
    r1: {
      name: 'Bu Ratna',
      profile: 'Pedagang warung sembako dan sayur (panel), dicacah tiap Senin',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(14500, 14500),
        2: v(16000, 15800),
        3: v(17000, 17000),
        // Same as two weeks ago; last week was a discount.
        4: { amount: 19000, history: [19000, 18000] },
        5: v(3500, 3500),
        6: v(48000, 48000),
        7: NA,
        8: NA,
        9: v(30000, 29000),
        10: v(42000, 41000),
        11: v(55000, 46000),
        12: v(38000, 38000),
        13: v(36000, 36000),
        14: v(14000, 14000),
        15: v(18000, 18000),
        16: v(16000, 16000),
        17: v(14000, 14000),
        18: NA,
        19: v(17500, 17500),
        20: v(22000, 21000),
      },
    },
    r2: {
      name: 'Pak Andi',
      profile: 'Pedagang di lorong sebelah, responden pengganti Bu Ratna (merek minyak dan mie berbeda)',
      channel: 'face_to_face',
      difficulty: 1,
      answers: {
        1: v(14600),
        4: v(19500),
        5: v(3600),
        9: v(30500),
        11: v(56000),
        12: v(38500),
        19: v(17500),
        20: v(22000),
      },
      rest: NA,
      // A new respondent: no history.
      noHistory: true,
    },
  },
  spe: {
    r1: {
      name: 'Ibu Linda',
      profile: 'Store manager dua cabang toko elektronik dan gawai; cabang ketiga dibuka November',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(5270, 5450),
        2: v(5000, 5300),
        3: 'Turun: Berakhirnya program diskon',
        4: 'Tetap',
        5: 0,
        6: v(4),
        7: 'Permintaan dalam negeri meningkat',
        9: 'Naik',
        11: v(8),
        12: 'Musim liburan sekolah',
        14: 'Naik',
        16: v(1),
        17: 'Dampak kenaikan harga BBM',
        19: 'Tetap',
        20: 0,
        21: v(2),
        22: 'Pengaruh hari raya keagamaan, tahun baru',
        24: 'Naik',
        26: v(2.5),
        27: 'Kurs Rupiah akan melemah (Dollar akan meningkat)',
        29: v(2.7),
        30: v(2.5),
        31: v(2.8),
      },
    },
    r2: {
      name: 'Pak Hendra',
      profile: 'Manajer supermarket, sibuk dan awalnya enggan menyebut omzet',
      channel: 'face_to_face',
      difficulty: 3,
      answers: {
        1: v(8400, 8000),
        2: v(9100, 8500),
        3: 'Naik: Banyaknya program diskon',
        4: 'Naik',
        6: v(6),
        7: 'Musim puasa dan persiapan lebaran',
        9: 'Tetap',
        10: 1,
        14: 'Naik',
        16: v(1.5),
        17: 'Pengaruh hari raya keagamaan, tahun baru',
        19: 'Tetap',
        20: 1,
        24: 'Naik',
        26: v(3),
        27: 'Dampak kenaikan harga BBM',
        29: v(2.6),
        30: v(2.8),
        31: v(3),
      },
    },
    r3: {
      name: 'Mbak Dewi',
      profile: 'Staf keuangan toko bahan bangunan, hanya bisa ditelepon, waktu sangat terbatas',
      channel: 'phone',
      difficulty: 3,
      answers: {
        1: v(1490, 1560),
        2: v(1380, 1450),
        3: 'Turun: Keadaan musim/cuaca yang tidak mendukung',
        4: 'Turun',
        6: v(5),
        8: 'Keadaan musim/cuaca yang tidak mendukung',
        9: 'Naik',
        11: v(10),
        12: 'Keadaan musim/cuaca yang mendukung',
        14: 'Tetap',
        15: 0,
        16: v(1),
        17: 'Distribusi barang terganggu',
        19: 'Naik',
        21: v(2.5),
        22: 'Dampak kenaikan TTL (Tarif Tenaga Listrik)',
        24: 'Naik',
        26: v(3),
        27: 'Kurs Rupiah akan melemah (Dollar akan meningkat)',
        29: v(2.5),
        30: v(3),
        31: v(3),
      },
    },
    r4: {
      name: 'Bu Rosa',
      profile:
        'Pemilik toko pakaian dan seragam dua lantai; penjualan Oktober turun setelah musim seragam sekolah lewat',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(680, 820),
        2: v(760, 760),
        3: 'Turun: Permintaan dalam negeri menurun',
        4: 'Naik',
        6: v(10),
        7: 'Musim puasa dan persiapan lebaran',
        9: 'Naik',
        11: v(12),
        12: 'Musim liburan sekolah',
        14: 'Tetap',
        15: 1,
        19: 'Naik',
        21: v(1.5),
        22: 'Pengaruh hari raya keagamaan, tahun baru',
        24: 'Naik',
        26: v(2),
        27: 'Dampak kenaikan harga BBM',
        29: v(2.6),
        30: v(2.7),
        31: v(2.9),
      },
      clarifications: {
        jebakan:
          'Menyebut omzet harian ("sehari sekitar 22 juta"). Omzet Oktober Rp680 juta baru disebut bila ditanya total satu bulan. Alasan turun hanya disebut bila ditanya.',
      },
    },
  },
  sk: {
    r1: {
      name: 'Bu Wati',
      profile: 'Ibu rumah tangga, pengeluaran sekitar Rp2,5 juta/bulan; suami pengemudi ojek daring',
      channel: 'face_to_face',
      difficulty: 1,
      answers: {
        1: 'Sedikit membaik',
        2: 'Sedikit menurun',
        3: 'Sama',
        4: 'Sama',
        5: 'Sedikit meningkat',
        6: 'Sama',
        7: 'Sedikit menurun',
        8: 'Sama',
        9: v(80, 80),
        10: v(15, 15),
        11: v(5, 5),
      },
    },
    r2: {
      name: 'Pak Rudi',
      profile: 'Karyawan swasta, pengeluaran sekitar Rp6 juta/bulan; menjawab cepat dan suka menyebut angka',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: 'Sama',
        2: 'Sama',
        3: 'Sedikit meningkat',
        4: 'Sedikit menurun',
        5: 'Sama',
        6: 'Sedikit menurun',
        7: 'Sedikit meningkat',
        8: 'Sedikit menurun',
        9: v(60, 60),
        10: v(25, 25),
        11: v(15, 15),
      },
    },
    r3: {
      name: 'Ibu Maya',
      profile: 'Pengusaha katering, pengeluaran sekitar Rp12 juta/bulan; sibuk dan curiga terhadap penggunaan data',
      channel: 'face_to_face',
      difficulty: 3,
      answers: {
        1: 'Sama',
        2: 'Sedikit meningkat',
        3: 'Sedikit meningkat',
        4: 'Sama',
        5: 'Sama',
        6: 'Sedikit meningkat',
        7: 'Sama',
        8: 'Sedikit meningkat',
        9: v(55, 55),
        10: v(20, 20),
        11: v(25, 25),
      },
    },
    r4: {
      name: 'Mas Fikri',
      profile: 'Pekerja lepas desain grafis, pengeluaran sekitar Rp4 juta/bulan; penghasilan tidak tetap',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: 'Sedikit memburuk',
        2: 'Sedikit menurun',
        3: 'Sedikit meningkat',
        4: 'Sedikit menurun',
        5: 'Sama',
        6: 'Sama',
        7: 'Sedikit menurun',
        8: 'Sedikit meningkat',
        9: v(70, 65),
        10: v(25, 25),
        11: v(5, 10),
      },
      clarifications: {
        jebakan:
          'Menjawab "biasa aja" untuk kegiatan usaha di kota; baru memilih "sedikit memburuk" bila semua pilihan dibacakan. Menyebut porsi dalam rupiah ("makan dan kos sekitar Rp2,8 juta, cicilan laptop sejuta, sisanya ditabung"), enumerator mengubahnya ke persen: 70/25/5. Penghasilan 6 bulan ke depan dijawab "tergantung klien" sampai ditanya perkiraannya.',
      },
    },
  },
  skdu: {
    r1: {
      name: 'Bu Fitri',
      // Keputusan 6 Nov: tidak ada form online; kesalahan isian online menjadi jebakan lisan saat ditelepon.
      profile: 'Manajer keuangan PT Sentosa Makmur Distribusi (fiktif); wawancara telepon, sibuk dan menjawab cepat',
      channel: 'phone',
      difficulty: 2,
      answers: {
        1: 'Naik',
        2: 'Naik',
        3: 'Naik',
        4: 'Tetap',
        5: v(2.5, 2.6),
        6: 'Naik',
        7: v(5.2, 5),
        8: v(7.5, 7.2),
        9: 'Ada',
        10: v(5, 5),
        11: v(12, 12),
        12: v(8, 8),
      },
      clarifications: {
        jebakan:
          'Awalnya menyebut kegiatan usaha "turun"; jadi "naik" bila enumerator menyadari penjualan naik. Menyebut inflasi "dua lima" (2,5%, bukan 25%). Menyebut upah "lima juta dua ratus ribu" (ditulis 5,2 juta). Awalnya tertukar: margin saat ini 8% dan minimum 12%; benar setelah enumerator menjelaskan arti margin minimum.',
      },
    },
    r2: {
      name: 'Pak Bambang',
      profile: 'Direktur operasional PT Graha Retail Nusantara (fiktif); sering mengisi asal',
      channel: 'face_to_face',
      difficulty: 3,
      answers: {
        1: 'Naik',
        2: 'Naik',
        3: 'Turun',
        4: 'Naik',
        5: v(2.8, 2.7),
        6: 'Naik',
        7: v(4.8, 4.6),
        8: v(6.5, 6.3),
        9: 'Tidak Ada',
        11: v(10, 10),
        12: v(6, 6),
      },
    },
  },
  'shpr-primer': {
    r1: {
      name: 'Pak Yoga',
      profile: 'Manajer pemasaran Griya Asri (fiktif), perumahan tapak di pinggiran Jakarta',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(520, 450),
        2: v(820, 790),
        3: v(1450, 1420),
        4: { amount: 35, history: [] },
        5: { amount: 40, history: [] },
        6: v(10, 10),
        7: v(20, 20),
        8: v(70, 70),
        9: '>5-8%',
        10: 'Normal',
        11: 'Suku Bunga KPR',
      },
    },
    // Keputusan 5 Nov malam: Tim 8 tinggal 1 enumerator, jadi Ibu Santi menjadi cadangan (kartu tidak dipakai).
    _r2_cadangan: {
      name: 'Ibu Santi',
      profile: 'Kepala pemasaran pengembang kedua; proyeknya hanya punya tipe menengah',
      channel: 'face_to_face',
      difficulty: 3,
      answers: {
        1: NA,
        2: v(940, 925),
        3: NA,
        4: { amount: 6, history: [] },
        5: { amount: 8, history: [] },
        6: v(17, 17),
        7: v(33, 33),
        8: v(50, 50),
        9: '1-3%',
        10: 'Turun',
        11: 'Perijinan/Birokrasi',
      },
    },
    r3: {
      name: 'Pak Hadi',
      profile: 'Sales manager pengembang klaster townhouse (fiktif); proyeknya hanya punya tipe menengah dan besar',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: NA,
        2: v(1150, 1120),
        3: v(1850, 1850),
        4: { amount: 12, history: [] },
        5: { amount: 20, history: [] },
        6: v(15, 15),
        7: v(25, 25),
        8: v(60, 60),
        9: '1-3%',
        10: 'Normal',
        11: 'Kenaikan Harga Bahan Bangunan',
      },
      clarifications: {
        jebakan:
          'Menyebut harga daftar di brosur (tipe menengah Rp1,25 miliar, sudah termasuk PPN, belum dikurangi cashback Rp100 juta untuk semua pembeli). Harga transaksi rata-rata Rp1,15 miliar baru disebut bila ditanya harga yang benar-benar dibayar pembeli. Menyebut "terjual 15 unit" termasuk 3 reservasi; 12 unit keluar bila ditanya yang sudah membayar DP. Tipe kecil "ada rencana tahun depan": dikosongkan.',
      },
    },
  },
  // Keputusan 5 Nov malam: SHPR Sekunder dipakai Tim 13 (1 enumerator, 2 responden). r1 dari kartu PDF (R3 Pak Teddy).
  'shpr-sekunder': {
    r1: {
      name: 'Pak Teddy',
      profile: 'Broker rumah sekunder, menjawab sambil menyetir',
      channel: 'phone',
      difficulty: 2,
      answers: {
        1: '140/160',
        2: v(2100, 2080),
        3: v(1950, 1920),
        4: v(9.5, 9.4),
        5: v(4.2, 4.2),
        6: 'Cepat (3-6 bulan)',
        7: 'Pegawai/karyawan',
        8: 'Kredit',
        9: v(1990, 1960),
        10: v(2, 2),
        11: v(2.5, 2.5),
      },
      clarifications: {
        jebakan:
          'Menyebut "laku 2,1 miliar" (harga penawaran) bila harga transaksi tidak ditanyakan terpisah; harga transaksi Rp1,95 miliar. Awalnya menyebut luas bangunan "sekitar 180"; angka 140/160 keluar bila diminta konfirmasi dari dokumen. Menyebut lama penjualan "120-an hari": enumerator memetakannya ke Cepat (3-6 bulan).',
      },
    },
    r2: {
      name: 'Ibu Lestari',
      profile: 'Agen properti rumah bekas di Jakarta Timur, kantor agen waralaba (fiktif)',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: '72/120',
        2: v(1350, 1350),
        3: v(1250, 1220),
        4: v(11, 10.8),
        5: v(4, 3.9),
        6: 'Sedang (6-9 bulan)',
        7: 'Pedagang',
        8: 'Cash Bertahap',
        9: v(1280, 1260),
        10: v(2.5, 2),
        11: v(3, 3),
      },
      clarifications: {
        jebakan:
          'Menyebut harga iklan di portal Rp1,35 miliar sebagai "harga rumahnya"; harga transaksi Rp1,25 miliar keluar bila ditanya harga sepakat akhir di akta jual beli. Menyebut harga tanah total "tanahnya 1,32 miliar" untuk 120 m²: enumerator menghitung Rp11 juta/m². Menyebut "laku cepat, 2 bulan" (dihitung sejak calon pembeli datang), padahal rumah sudah dipasarkan 7 bulan: Sedang (6-9 bulan).',
      },
    },
  },
  ppkom: {
    r1: {
      name: 'Pak Arif',
      profile: 'Building manager Menara Sentral (fiktif), gedung perkantoran sewa',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(1600, 1600),
        2: v(185, 180),
        3: v(95, 95),
        4: v(78, 75),
        5: 'Kuartalan',
        6: 'Naik',
        7: 'Naik',
        8: 'Permintaan meningkat',
        9: v(190, 185),
        10: 'Naik',
        11: 'Lokasi yang strategis',
      },
    },
    r2: {
      name: 'Ibu Nadia',
      profile: 'Leasing manager Graha Niaga (fiktif), berhati-hati soal data, sedang kehilangan penyewa',
      channel: 'face_to_face',
      difficulty: 2,
      answers: {
        1: v(1200, 1200),
        2: v(145, 150),
        3: v(85, 85),
        4: v(64, 70),
        5: 'Tahunan',
        6: 'Turun',
        7: 'Turun',
        8: 'Persaingan pasar/kompetisi',
        9: v(145, 150),
        10: 'Tetap',
        11: 'Harga sewa/beli yang relatif murah',
      },
    },
    r3: {
      name: 'Mas Dika',
      profile: 'Marketing leasing Wisma Andalan (fiktif); mystery shopping, enumerator berperan calon penyewa',
      channel: 'phone',
      difficulty: 3,
      answers: {
        1: v(1500, 1500),
        2: v(200, 195),
        3: v(90, 90),
        4: v(82, 82),
        5: 'Kuartalan',
        6: 'Tetap',
        7: 'Naik',
        8: 'Tren harga di pasar naik',
        9: v(200, 200),
        10: 'Tetap',
        11: 'Menghindari kemacetan',
      },
    },
  },
};

// Ranges widened so card answers are not range errors (validation min/max came from the generated base).
const RANGES = {
  spe: { 1: { min: 100, max: 50000 }, 2: { min: 100, max: 50000 } },
  ppkom: { 1: { min: 200, max: 10000 } },
  'shpr-primer': { 4: { min: 1 }, 5: { min: 1 } },
};

/** Number questions that may be left empty, with the label of the box (kartu P3: komoditas lain "Kosong"). */
const BLANK = { 'pihps-pasokan': 'Tidak ada pasokan' };

/** The cards count 15 eggs per kg (Rp2.000 per butir = Rp30.000/kg). */
const BUTIR_PER_KG = 15;

const NUMERIC = ['price', 'number', 'percent'];
const fix = (x) => Math.round(x * 1e6) / 1e6;

/** Older history scaled so the series ends at `prev` (keeps the sparkline shape). */
function historyTo(old, prev, step) {
  if (prev == null) return [];
  if (!old?.length || !old[old.length - 1]) return [prev];
  const k = prev / old[old.length - 1];
  const out = old.map((x) => fix(Math.round((x * k) / step) * step));
  out[out.length - 1] = prev;
  return out;
}

function apply(cluster) {
  const instruments = readJson(`instruments/${cluster}.json`);
  const personas = readJson(`personas/${cluster}.json`);
  for (const ins of instruments) {
    for (const q of ins.questions) if (q.unit_rule.convert?.butir) q.unit_rule.convert.butir = BUTIR_PER_KG;
    const cards = CARDS[ins.survey_key];
    if (!cards) continue;
    for (const [n, r] of Object.entries(RANGES[ins.survey_key] ?? {}))
      Object.assign(ins.questions[Number(n) - 1].validation, r);
    // Data Pasokan (6 Nov): the generated minimums sat above the cards' volumes (Haji Darmo 12-25 kuintal), so card
    // answers were "di luar rentang". Any positive weekly volume is plausible; unit slips are caught by the 10x check.
    if (ins.survey_key === 'pihps-pasokan')
      for (const q of ins.questions.filter((x) => x.answer_type === 'number'))
        q.validation.min = q.unit_rule.std === 'kiloliterq' ? 0.1 : 1;
    if (BLANK[ins.survey_key])
      for (const q of ins.questions.filter((x) => NUMERIC.includes(x.answer_type))) {
        q.blank_allowed = true;
        q.validation.na = BLANK[ins.survey_key];
      }
    for (const p of personas.filter((x) => x.survey_key === ins.survey_key)) {
      const card = cards[p.key];
      if (!card) {
        p.behavior = { ...p.behavior, reserve: true };
        continue;
      }
      Object.assign(p, { name: card.name, profile: card.profile, channel: card.channel, difficulty: card.difficulty });
      p.behavior = { ...p.behavior, reserve: false, actor_card: true };
      if (card.clarifications) p.clarifications = { ...p.clarifications, ...card.clarifications };
      const key = {};
      ins.questions.forEach((q, i) => {
        const raw = card.answers[i + 1] ?? (card.rest && NUMERIC.includes(q.answer_type) ? card.rest : undefined);
        const step = q.validation.round ?? 1;
        if (raw === undefined) {
          // Not asked on this persona's path (skip logic) or a choice without an answer.
          delete q.prior_value[p.key];
          return;
        }
        if (q.answer_type === 'text') {
          key[q.key] = { text: String(raw) };
          return;
        }
        if (typeof raw === 'string' || typeof raw === 'number') {
          const idx = typeof raw === 'number' ? raw : q.options.indexOf(raw);
          if (idx < 0) throw new Error(`${ins.survey_key}/${p.key} no. ${i + 1}: pilihan "${raw}" tidak ada`);
          key[q.key] = { choice: idx };
          // Choices keep their generated history, ending at the card answer (no surprise jumps).
          const h = q.prior_value[p.key];
          if (card.noHistory) delete q.prior_value[p.key];
          else if (h?.length) h[h.length - 1] = idx;
          return;
        }
        if (raw.na) {
          key[q.key] = { na: true };
          if (raw.prev != null) q.prior_value[p.key] = historyTo(q.prior_value[p.key], raw.prev, step);
          else delete q.prior_value[p.key];
          return;
        }
        key[q.key] = { amount: raw.amount, unit: q.unit_rule.std ?? q.unit_options[0], period: null };
        if (card.noHistory) delete q.prior_value[p.key];
        else if (raw.history) q.prior_value[p.key] = raw.history;
        else q.prior_value[p.key] = historyTo(q.prior_value[p.key], raw.prev ?? raw.amount, step);
      });
      p.answer_key = key;
    }
  }
  writeJson(`instruments/${cluster}.json`, instruments);
  writeJson(`personas/${cluster}.json`, personas);
}

for (const c of ['pasar_harga', 'usaha_konsumen', 'properti']) apply(c);
console.log('Persona disamakan dengan kartu aktor.');
