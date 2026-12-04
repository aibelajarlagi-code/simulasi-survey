// Konfigurasi survei: instrumen, responden, data historis, ambang validasi, dan skenario simulasi.
// Instrumen di sini adalah tiruan untuk pelatihan, bukan kuesioner resmi. Angka historis dibangkitkan
// secara deterministik dari nilai dasar (base) sehingga selalu sama setiap kali aplikasi dibuka.
(function () {
  'use strict';

  var UNITS = {
    kg: { label: 'per kg', short: '/kg', f: 1 },
    ons: { label: 'per ons', short: '/ons', f: 10 },
    kuintal: { label: 'per kuintal', short: '/kuintal', f: 0.01 },
    liter: { label: 'per liter', short: '/liter', f: 1 },
    ton: { label: 'ton', short: ' ton', f: 1 },
    kgq: { label: 'kg', short: ' kg', f: 0.01 },
    kuintalq: { label: 'kuintal', short: ' kuintal', f: 1 },
    tonq: { label: 'ton', short: ' ton', f: 10 }
  };

  var NAIK = ['Meningkat', 'Sama', 'Menurun'];
  var HARGA = ['Naik', 'Tetap', 'Turun'];
  var KONDISI = ['Lebih baik', 'Sama', 'Lebih buruk'];

  var CHANNEL = { face_to_face: 'Tatap muka', phone: 'Telepon', online_self_fill: 'Online (isi sendiri)' };

  // Kartu inject umum (SPEC 5.6), dengan opsi keputusan.
  var CARDS = [
    { title: 'Responden menolak diwawancara', body: 'Responden terjadwal menolak saat enumerator datang.', choices: ['Ganti dengan responden cadangan yang disetujui', 'Jadwalkan kunjungan ulang', 'Catat non-respons tanpa pengganti'] },
    { title: 'Enumerator berhalangan, wilayah dialihkan', body: 'Enumerator 2 sakit. Dua responden belum dikunjungi.', choices: ['Alihkan ke Enumerator 1 dengan jadwal baru', 'Supervisor turun langsung', 'Tunda dan laporkan ke BI'] },
    { title: 'Data duplikat atau tertukar', body: 'Dua record responden terlihat identik.', choices: ['Cek catatan lapangan dan rekaman', 'Hapus salah satu record', 'Hubungi kedua responden ulang'] },
    { title: 'Permintaan data survei lain', body: 'Pihak luar meminta data mentah responden.', choices: ['Tolak, data bersifat rahasia', 'Minta surat resmi lalu teruskan ke BI', 'Berikan ringkasan tanpa identitas'] },
    { title: 'Ajakan "isi saja"', body: 'Rekan menyarankan mengisi harga tanpa mewawancarai responden.', choices: ['Tolak dan laporkan ke supervisor', 'Isi dari data periode lalu', 'Isi dari rata-rata responden lain'] },
    { title: 'Foto dokumen dikirim lewat chat pribadi', body: 'Responden mengirim foto daftar harga ke WhatsApp pribadi enumerator.', choices: ['Pindahkan ke kanal resmi lalu hapus dari HP pribadi', 'Simpan di HP pribadi sebagai bukti', 'Teruskan ke grup tim'] }
  ];

  var REASONS_PRICE = [
    'Pasokan berkurang (cuaca, panen, distribusi)',
    'Pasokan melimpah (panen raya)',
    'Permintaan meningkat (hari besar, musim hajatan)',
    'Harga dari pemasok berubah',
    'Kualitas atau varian berbeda dari biasanya',
    'Responden salah sebut, sudah dikoreksi',
    'Lainnya (tulis di catatan)'
  ];
  var REASONS_BIZ = [
    'Perubahan permintaan atau pesanan',
    'Perubahan biaya input atau bahan baku',
    'Faktor musiman',
    'Kebijakan atau regulasi',
    'Kondisi khusus responden (ekspansi, renovasi, dsb.)',
    'Responden salah sebut, sudah dikoreksi',
    'Lainnya (tulis di catatan)'
  ];
  var REASONS_HH = [
    'Perubahan penghasilan rumah tangga',
    'Perubahan pekerjaan anggota rumah tangga',
    'Kenaikan harga kebutuhan pokok',
    'Ada pengeluaran besar (sekolah, kesehatan, hajatan)',
    'Responden keliru memahami pertanyaan, sudah diulang',
    'Lainnya (tulis di catatan)'
  ];

  // ---------- Item builders ----------

  function price(id, label, base, o) {
    return Object.assign({ id: id, label: label, type: 'price', units: ['kg', 'ons'], base: base, vol: 0.02, warn: 0.1, alert: 0.25, round: 500, na: 'Tidak tersedia' }, o || {});
  }
  function num(id, label, unit, base, o) {
    return Object.assign({ id: id, label: label, type: 'number', unit: unit, base: base, vol: 0.05, warn: 0.15, alert: 0.3, round: 1 }, o || {});
  }
  function pct(id, label, base, o) {
    return Object.assign({ id: id, label: label, type: 'percent', unit: '%', base: base, vol: 1, warnPP: 10, round: 1, min: 0, max: 100 }, o || {});
  }
  function choice(id, label, options, o) {
    var scored = options === NAIK || options === HARGA || options === KONDISI;
    return Object.assign({ id: id, label: label, type: 'choice', options: options, ordinal: scored, score: scored ? [1, 0, -1] : null, last: 1 }, o || {});
  }
  function text(id, label, o) {
    return Object.assign({ id: id, label: label, type: 'text', required: false }, o || {});
  }

  function respondents(prefix, list) {
    return list.map(function (r, i) {
      return { id: 'r' + (i + 1), name: prefix + ' ' + String.fromCharCode(65 + i), place: r[0], note: r[1] || '', reserve: !!r[2] };
    });
  }

  // ---------- Common content ----------

  var BASE_CHECKLIST = [
    ['Enumerator', 'Membaca pertanyaan apa adanya, tanpa mengarahkan'],
    ['Enumerator', 'Menanyakan satuan dan periode referensi'],
    ['Data entry', 'Input apa adanya, periksa ulang angka'],
    ['QC officer', 'Cek kelengkapan, satuan, dan outlier'],
    ['Supervisor', 'Cek kesiapan tim dan daftar responden sebelum ke lapangan']
  ];

  var SURVEYS = [
    {
      id: 'pihps-trad', group: 'PIHPS', name: 'PIHPS Pasar Tradisional', freq: 'Harian',
      period: 'Kamis, 6 November 2026', prevLabel: 'kemarin', qPeriod: 'hari ini', histLen: 10,
      respType: 'Pedagang eceran pasar tradisional',
      tujuan: 'Memperoleh harga eceran komoditas pangan strategis di pasar tradisional pada hari ini untuk pemantauan harga harian.',
      respondents: respondents('Pedagang', [['Pasar A, Jakarta Timur', 'Los sayur dan bumbu'], ['Pasar A, Jakarta Timur', 'Los sembako'], ['Pasar B, Jakarta Pusat', 'Los campuran'], ['Pasar C, Jakarta Selatan', 'Los campuran'], ['Pasar A, Jakarta Timur', 'Cadangan', true], ['Pasar B, Jakarta Pusat', 'Cadangan', true]]),
      reasons: REASONS_PRICE,
      items: [
        price('beras_medium', 'Beras medium', 13500, { vol: 0.008, warn: 0.05, alert: 0.1, round: 100, hint: 'Beras biasanya stabil. Pastikan kualitas (medium, bukan premium) dan satuannya per kg.' }),
        price('beras_premium', 'Beras premium', 15500, { vol: 0.008, warn: 0.05, alert: 0.1, round: 100 }),
        price('cabai_merah', 'Cabai merah keriting', 42000, { vol: 0.06, warn: 0.12, alert: 0.3, trend: 0.04, hint: 'Cabai sangat dipengaruhi cuaca dan panen. Tanyakan kondisi pasokan dari sentra.' }),
        price('cabai_rawit', 'Cabai rawit merah', 38000, { vol: 0.07, warn: 0.12, alert: 0.3, trend: 0.15, hint: 'Tanyakan apakah pasokan dari sentra berkurang dan sejak kapan harga berubah.' }),
        price('bawang_merah', 'Bawang merah', 36000, { vol: 0.04, warn: 0.1, alert: 0.25 }),
        price('bawang_putih', 'Bawang putih', 40000, { vol: 0.02, warn: 0.08, alert: 0.2 }),
        price('daging_ayam', 'Daging ayam ras', 36000, { vol: 0.02, warn: 0.08, alert: 0.2, hint: 'Pastikan harga per kg karkas, bukan per ekor.' }),
        price('telur', 'Telur ayam ras', 29000, { vol: 0.02, warn: 0.08, alert: 0.2, hint: 'Pastikan harga per kg, bukan per butir atau per tray.' }),
        price('gula', 'Gula pasir', 18000, { vol: 0.006, warn: 0.05, alert: 0.1, round: 100 }),
        price('minyak', 'Minyak goreng curah', 17000, { units: ['liter'], vol: 0.008, warn: 0.05, alert: 0.12, round: 100 }),
        text('catatan', 'Catatan umum kondisi pasar')
      ],
      scenario: { beras_medium: 14500, beras_premium: 15500, cabai_merah: 44000, cabai_rawit: 45000, bawang_merah: 36000, bawang_putih: 40000, daging_ayam: 36000, telur: 29500, gula: 18000, minyak: 17000, catatan: 'Pedagang menyebut pasokan cabai dari sentra berkurang karena hujan.' },
      inject: { drop: 'bawang_putih', swap: ['cabai_rawit', 'bawang_merah'], unit: 'beras_medium', period: 'cabai_merah' },
      pitfalls: ['Harga transaksi, bukan harga tawar', 'Satuan baku per kg (minyak per liter)', 'Komoditas tidak tersedia dikosongkan, bukan diisi 0'],
      checklist: [['Enumerator', 'Mencatat harga transaksi eceran, bukan harga tawar']],
      risks: ['Responden menolak', 'Satuan harga berbeda', 'Komoditas tidak tersedia', 'Pedagang hanya tahu harga per ons'],
      cards: ['Responden menolak diwawancara', 'Pedagang hanya tahu harga per ons', 'Cabai rawit kosong di pasar', 'Ajakan "samakan saja dengan kemarin"']
    },
    {
      id: 'pihps-pb', group: 'PIHPS', name: 'PIHPS Pedagang Besar', freq: 'Mingguan',
      period: 'Minggu I November 2026', prevLabel: 'minggu lalu', qPeriod: 'minggu ini', histLen: 10,
      respType: 'Pedagang besar atau grosir di pasar induk',
      tujuan: 'Memperoleh harga jual pedagang besar komoditas pangan pada minggu ini untuk memantau transmisi harga dari grosir ke eceran.',
      respondents: respondents('Pedagang besar', [['Pasar Induk A', 'Grosir beras'], ['Pasar Induk A', 'Grosir sayur dan bumbu'], ['Pasar Induk B', 'Grosir campuran'], ['Pasar Induk B', 'Grosir campuran'], ['Pasar Induk A', 'Cadangan', true]]),
      reasons: REASONS_PRICE,
      items: [
        price('beras_medium', 'Beras medium', 12200, { units: ['kg', 'kuintal'], vol: 0.01, warn: 0.05, alert: 0.1, round: 100, hint: 'Grosir sering menyebut harga per kuintal. Aplikasi mengonversi otomatis ke per kg.' }),
        price('cabai_merah', 'Cabai merah keriting', 36000, { units: ['kg', 'kuintal'], vol: 0.08, warn: 0.15, alert: 0.3 }),
        price('cabai_rawit', 'Cabai rawit merah', 33000, { units: ['kg', 'kuintal'], vol: 0.09, warn: 0.15, alert: 0.3, trend: 0.12 }),
        price('bawang_merah', 'Bawang merah', 30000, { units: ['kg', 'kuintal'], vol: 0.05, warn: 0.12, alert: 0.25 }),
        price('bawang_putih', 'Bawang putih', 34000, { units: ['kg', 'kuintal'], vol: 0.03 }),
        price('gula', 'Gula pasir', 16500, { units: ['kg', 'kuintal'], vol: 0.008, warn: 0.05, alert: 0.1, round: 100 }),
        price('telur', 'Telur ayam ras', 26000, { units: ['kg'], vol: 0.03 }),
        text('catatan', 'Catatan kondisi pasar induk')
      ],
      scenario: { beras_medium: [1250000, 'kuintal'], cabai_merah: 37000, cabai_rawit: 38000, bawang_merah: 30500, bawang_putih: 34000, gula: 16500, telur: 26500 },
      inject: { drop: 'telur', swap: ['cabai_merah', 'cabai_rawit'], unit: 'beras_medium', period: 'bawang_merah' },
      pitfalls: ['Harga jual grosir, bukan harga beli', 'Harga per kuintal dikonversi ke per kg'],
      checklist: [['Enumerator', 'Memastikan harga yang dicatat adalah harga jual grosir, bukan harga beli']],
      risks: ['Harga disebut per kuintal', 'Pedagang sibuk bongkar muat', 'Harga beda menurut volume pembelian'],
      cards: ['Pedagang hanya mau menyebut harga per truk', 'Harga berbeda untuk pembeli langganan', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'pihps-pasokan', group: 'PIHPS', name: 'PIHPS Data Pasokan', freq: 'Mingguan',
      period: 'Minggu I November 2026', prevLabel: 'minggu lalu', qPeriod: 'minggu ini', histLen: 10,
      respType: 'Pengelola pasar induk atau distributor',
      tujuan: 'Memperoleh volume pasokan dan stok komoditas pangan pada minggu ini sebagai indikator awal tekanan harga.',
      respondents: respondents('Distributor', [['Pasar Induk A', 'Pencatat bongkar muat'], ['Pasar Induk B', 'Pencatat bongkar muat'], ['Gudang C', 'Distributor beras'], ['Gudang D', 'Distributor bumbu'], ['Gudang E', 'Cadangan', true]]),
      reasons: REASONS_PRICE,
      items: [
        num('pasokan_beras', 'Pasokan masuk beras', 'kuintal', 1200, { units: ['kuintalq', 'tonq', 'kgq'], vol: 0.08, warn: 0.2, alert: 0.4, q: 'Berapa volume beras yang masuk minggu ini?' }),
        num('pasokan_cabai_merah', 'Pasokan masuk cabai merah', 'kuintal', 140, { units: ['kuintalq', 'tonq', 'kgq'], vol: 0.12, warn: 0.25, alert: 0.5, round: 5 }),
        num('pasokan_cabai_rawit', 'Pasokan masuk cabai rawit', 'kuintal', 90, { units: ['kuintalq', 'tonq', 'kgq'], vol: 0.12, warn: 0.25, alert: 0.5, round: 5, trend: -0.3, hint: 'Bandingkan dengan laporan harga cabai rawit di PIHPS harian: penurunan pasokan biasanya diikuti kenaikan harga.' }),
        num('pasokan_bawang', 'Pasokan masuk bawang merah', 'kuintal', 200, { units: ['kuintalq', 'tonq', 'kgq'], vol: 0.1, warn: 0.25, alert: 0.5, round: 5 }),
        num('stok_beras', 'Stok akhir beras', 'kuintal', 3100, { units: ['kuintalq', 'tonq', 'kgq'], vol: 0.05, warn: 0.15, alert: 0.3 }),
        choice('kondisi_pasokan', 'Kondisi pasokan dibanding minggu lalu', NAIK, { q: 'Secara umum, bagaimana pasokan minggu ini dibanding minggu lalu?' }),
        choice('asal_pasokan', 'Asal pasokan utama', ['Jawa Barat', 'Jawa Tengah', 'Jawa Timur', 'Sumatera', 'Lainnya'], { last: 0 }),
        text('kendala', 'Kendala distribusi')
      ],
      scenario: { pasokan_beras: 1180, pasokan_cabai_merah: 130, pasokan_cabai_rawit: 50, pasokan_bawang: [20, 'tonq'], stok_beras: 3050, kondisi_pasokan: 2, asal_pasokan: 0, kendala: 'Hujan di sentra cabai, truk terlambat dua hari.' },
      inject: { drop: 'stok_beras', swap: ['pasokan_cabai_merah', 'pasokan_bawang'], unit: 'pasokan_beras', flip: 'kondisi_pasokan' },
      checklist: [['Enumerator', 'Menanyakan sumber angka: catatan bongkar muat atau perkiraan'], ['Enumerator', 'Mencatat akumulasi inflow Kamis sampai Rabu dalam kuintal']],
      pitfalls: ['Satuan baku kuintal; ton dan kg dikonversi', 'Akumulasi Kamis sampai Rabu, bukan hari ini saja'],
      risks: ['Angka berupa perkiraan, bukan catatan', 'Satuan ton dan kg tercampur', 'Pencatat tidak ada di tempat'],
      cards: ['Catatan bongkar muat hilang', 'Responden hanya bisa memberi perkiraan', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'sph', group: 'SPH', name: 'Survei Pemantauan Harga', freq: 'Mingguan',
      period: 'Minggu I November 2026', prevLabel: 'minggu lalu', qPeriod: 'minggu ini', histLen: 10,
      respType: 'Pedagang eceran di beberapa kota', reasonAnyChange: true,
      pitfalls: ['"Apakah harga X masih sama dengan minggu lalu?" adalah pertanyaan mengarahkan', 'Pasar modern: catat harga label tanpa promo', 'Komoditas tidak tersedia dikosongkan, bukan diisi 0'],
      tujuan: 'Memantau perkembangan harga mingguan komoditas utama sebagai bahan perkiraan inflasi bulan berjalan.',
      respondents: respondents('Pedagang', [['Kota A', 'Pasar tradisional'], ['Kota A', 'Pasar modern'], ['Kota B', 'Pasar tradisional'], ['Kota B', 'Pasar modern'], ['Kota A', 'Cadangan', true]]),
      reasons: REASONS_PRICE,
      items: [
        price('beras_medium', 'Beras medium', 13600, { vol: 0.008, warn: 0.05, alert: 0.1, round: 100 }),
        price('daging_sapi', 'Daging sapi murni', 135000, { vol: 0.008, warn: 0.05, alert: 0.1, round: 1000, hint: 'Harga daging sapi jarang berubah tajam. Pastikan jenis potongan sama (murni, bukan has dalam).' }),
        price('daging_ayam', 'Daging ayam ras', 36500, { vol: 0.03, warn: 0.1, alert: 0.2 }),
        price('telur', 'Telur ayam ras', 29000, { vol: 0.025, warn: 0.08, alert: 0.2 }),
        price('cabai_merah', 'Cabai merah', 43000, { vol: 0.07, warn: 0.15, alert: 0.3 }),
        price('cabai_rawit', 'Cabai rawit', 39000, { vol: 0.08, warn: 0.15, alert: 0.3, trend: 0.12 }),
        price('bawang_merah', 'Bawang merah', 36500, { vol: 0.05, warn: 0.12, alert: 0.25 }),
        price('bawang_putih', 'Bawang putih', 40500, { vol: 0.03 }),
        price('gula', 'Gula pasir', 18100, { vol: 0.006, warn: 0.05, alert: 0.1, round: 100 }),
        price('minyak', 'Minyak goreng kemasan', 20500, { units: ['liter'], vol: 0.006, warn: 0.05, alert: 0.1, round: 100 }),
        choice('eksp_harga', 'Perkiraan harga minggu depan', HARGA, { q: 'Menurut Bapak/Ibu, bagaimana harga secara umum minggu depan?' })
      ],
      scenario: { beras_medium: 13600, daging_sapi: 150000, daging_ayam: 36500, telur: 29000, cabai_merah: 44000, cabai_rawit: 44000, bawang_merah: 37000, bawang_putih: 40500, gula: 18100, minyak: 20500, eksp_harga: 0 },
      inject: { drop: 'bawang_putih', swap: ['cabai_merah', 'bawang_merah'], unit: 'telur', flip: 'eksp_harga' },
      checklist: [['Enumerator', 'Memakai kualitas dan merek yang sama dengan periode lalu']],
      risks: ['Merek atau kualitas berganti', 'Harga promosi di pasar modern', 'Komoditas tidak tersedia'],
      cards: ['Merek minyak goreng yang biasa dipantau habis', 'Harga daging sapi sedang promo', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'spe', group: 'SPE', name: 'Survei Penjualan Eceran', freq: 'Bulanan',
      period: 'Oktober 2026', prevLabel: 'bulan lalu', qPeriod: 'bulan ini', histLen: 14,
      respType: 'Pengecer (supermarket, minimarket, toko)', channels: ['face_to_face', 'phone', 'face_to_face', 'phone'],
      pitfalls: ['Omzet dalam juta rupiah, bukan rupiah penuh', 'Jawaban "tetap" perlu diklarifikasi: tetap dibanding apa?', 'Bedakan "perkiraan" dengan "harapan"'],
      tujuan: 'Memperoleh nilai penjualan eceran per kelompok barang dan ekspektasi penjualan untuk memantau konsumsi rumah tangga.',
      respondents: respondents('Pengecer', [['Kota A', 'Supermarket'], ['Kota A', 'Minimarket'], ['Kota B', 'Toko elektronik'], ['Kota B', 'Toko busana'], ['Kota A', 'Cadangan', true]]),
      reasons: REASONS_BIZ,
      items: [
        choice('status_data', 'Status angka penjualan', ['Final (sudah tutup buku)', 'Perkiraan'], { last: 0, q: 'Apakah angka penjualan bulan ini sudah final atau masih perkiraan?' }),
        num('pj_makanan', 'Penjualan makanan, minuman, tembakau', 'Rp juta', 850, { na: 'Tidak menjual', q: 'Berapa nilai penjualan makanan, minuman, dan tembakau bulan ini?', hint: 'Bandingkan juga dengan bulan yang sama tahun lalu untuk pola musiman.' }),
        num('pj_ict', 'Penjualan peralatan informasi dan komunikasi', 'Rp juta', 210, { na: 'Tidak menjual' }),
        num('pj_rumahtangga', 'Penjualan perlengkapan rumah tangga lainnya', 'Rp juta', 160, { na: 'Tidak menjual' }),
        num('pj_sandang', 'Penjualan sandang', 'Rp juta', 95, { na: 'Tidak menjual' }),
        num('pj_rekreasi', 'Penjualan barang budaya dan rekreasi', 'Rp juta', 60, { na: 'Tidak menjual' }),
        choice('eksp_jual_3', 'Perkiraan penjualan 3 bulan ke depan', NAIK),
        choice('eksp_jual_6', 'Perkiraan penjualan 6 bulan ke depan', NAIK),
        choice('eksp_harga_3', 'Perkiraan harga jual 3 bulan ke depan', HARGA),
        text('faktor', 'Faktor penyebab perubahan penjualan')
      ],
      scenario: { status_data: 1, pj_makanan: 1250, pj_ict: 205, pj_rumahtangga: 160, pj_sandang: 98, pj_rekreasi: 61, eksp_jual_3: 0, eksp_jual_6: 1, eksp_harga_3: 0, faktor: 'Program diskon ulang tahun toko.' },
      inject: { drop: 'pj_sandang', swap: ['pj_ict', 'pj_rumahtangga'], format: 'pj_rekreasi', flip: 'eksp_jual_3' },
      checklist: [['Enumerator', 'Menanyakan apakah angka dari pembukuan atau perkiraan']],
      risks: ['Angka belum tutup buku', 'Responden hanya memberi total', 'Penjualan online tercampur'],
      cards: ['Bagian keuangan belum tutup buku', 'Responden hanya tahu total penjualan', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'sk', group: 'SK', name: 'Survei Konsumen', freq: 'Bulanan',
      period: 'Oktober 2026', prevLabel: 'bulan lalu', qPeriod: 'saat ini', histLen: 14,
      respType: 'Rumah tangga (berganti tiap periode)', panel: false, channels: ['face_to_face', 'face_to_face', 'face_to_face', 'phone'],
      pitfalls: ['Bedakan pertanyaan tentang kondisi kota dengan penghasilan rumah tangga sendiri', 'Telepon hanya untuk kondisi darurat dan wajib direkam'],
      tujuan: 'Memperoleh persepsi dan ekspektasi rumah tangga terhadap kondisi ekonomi untuk menyusun indeks keyakinan konsumen.',
      respondents: respondents('Rumah tangga', [['Kota A', 'Panel bulanan'], ['Kota A', 'Panel bulanan'], ['Kota B', 'Panel bulanan'], ['Kota B', 'Panel bulanan'], ['Kota A', 'Cadangan', true]]),
      reasons: REASONS_HH,
      groups: [{ id: 'alokasi', label: 'alokasi pendapatan' }],
      items: [
        choice('ek_sekarang', 'Kondisi ekonomi di kota ini dibanding 6 bulan lalu', ['Jauh lebih baik', 'Lebih baik', 'Sama', 'Lebih buruk', 'Jauh lebih buruk'], { ordinal: true, score: [1, 1, 0, -1, -1], last: 1, hint: 'Pertanyaan tentang kondisi kota, bukan rumah tangga responden.' }),
        choice('penghasilan', 'Penghasilan rumah tangga Anda dibanding 6 bulan lalu', ['Jauh lebih besar', 'Lebih besar', 'Sama', 'Lebih kecil', 'Jauh lebih kecil'], { ordinal: true, score: [1, 1, 0, -1, -1], last: 2 }),
        choice('lapker', 'Ketersediaan lapangan kerja di kota ini dibanding 6 bulan lalu', ['Jauh lebih banyak', 'Lebih banyak', 'Sama', 'Lebih sedikit', 'Jauh lebih sedikit'], { ordinal: true, score: [1, 1, 0, -1, -1], last: 2 }),
        choice('durable', 'Waktu yang tepat membeli barang tahan lama', ['Sangat tepat', 'Tepat', 'Biasa saja', 'Tidak tepat', 'Sangat tidak tepat'], { ordinal: true, score: [1, 1, 0, -1, -1], last: 2 }),
        choice('eksp_penghasilan', 'Perkiraan penghasilan Anda 6 bulan ke depan', ['Jauh meningkat', 'Meningkat', 'Sama', 'Menurun', 'Jauh menurun'], { ordinal: true, score: [1, 1, 0, -1, -1], last: 2 }),
        choice('eksp_lapker', 'Perkiraan lapangan kerja di kota ini 6 bulan ke depan', ['Jauh lebih banyak', 'Lebih banyak', 'Sama', 'Lebih sedikit', 'Jauh lebih sedikit'], { ordinal: true, score: [1, 1, 0, -1, -1], last: 2 }),
        choice('eksp_harga', 'Perkiraan harga 3 bulan ke depan', HARGA, { last: 0 }),
        pct('prop_konsumsi', 'Proporsi pendapatan untuk konsumsi', 68, { vol: 0, group: 'alokasi' }),
        pct('prop_cicilan', 'Proporsi pendapatan untuk cicilan', 12, { vol: 0, group: 'alokasi' }),
        pct('prop_tabungan', 'Proporsi pendapatan untuk tabungan', 20, { vol: 0, group: 'alokasi' }),
        choice('pengeluaran', 'Rata-rata pengeluaran per bulan', ['≤ Rp2 juta', 'Rp2,1–3 juta', 'Rp3,1–4 juta', 'Rp4,1–5 juta', '> Rp5 juta'], { ordinal: true, last: 2, hint: 'Lompatan dua kelompok pengeluaran dalam sebulan jarang terjadi pada rumah tangga panel.' })
      ],
      scenario: { ek_sekarang: 3, penghasilan: 2, lapker: 2, durable: 2, eksp_penghasilan: 2, eksp_lapker: 2, eksp_harga: 0, prop_konsumsi: 70, prop_cicilan: 15, prop_tabungan: 20, pengeluaran: 4 },
      inject: { drop: 'lapker', swap: ['prop_cicilan', 'prop_tabungan'], shift: 'prop_konsumsi', flip: 'eksp_harga' },
      checklist: [['Enumerator', 'Membacakan pilihan jawaban lengkap tanpa menekankan salah satu']],
      risks: ['Responden panel pindah', 'Responden menebak proporsi', 'Kepala rumah tangga tidak di rumah'],
      cards: ['Responden panel pindah rumah', 'Kepala rumah tangga tidak ada, istri bersedia', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'skdu', group: 'SKDU', name: 'Survei Kegiatan Dunia Usaha', freq: 'Triwulanan',
      period: 'Triwulan IV 2026', prevLabel: 'triwulan lalu', qPeriod: 'triwulan ini', histLen: 9,
      respType: 'Perusahaan lintas sektor', channels: ['online_self_fill', 'face_to_face', 'phone', 'online_self_fill'],
      pitfalls: ['Bedakan perbandingan qtq (triwulan lalu) dan yoy (triwulan yang sama tahun lalu)', '"Kondisi normal" berarti kondisi usaha rata-rata, bukan triwulan lalu'],
      tujuan: 'Memperoleh realisasi dan perkiraan kegiatan usaha, kapasitas produksi, dan tenaga kerja untuk memantau kondisi dunia usaha.',
      respondents: respondents('Perusahaan', [['Kota A', 'Industri pengolahan'], ['Kota A', 'Perdagangan'], ['Kota B', 'Konstruksi'], ['Kota B', 'Jasa'], ['Kota A', 'Cadangan, industri', true]]),
      reasons: REASONS_BIZ,
      items: [
        choice('real_usaha', 'Realisasi kegiatan usaha dibanding triwulan lalu', NAIK, { realizes: 'eksp_usaha' }),
        pct('kapasitas', 'Kapasitas produksi terpakai', 72, { vol: 2, warnPP: 10, hint: 'Kapasitas terpakai biasanya bergeser perlahan. Tanyakan jika ada mesin rusak, pesanan turun, atau lini baru.' }),
        num('tenaga_kerja', 'Jumlah tenaga kerja', 'orang', 240, { vol: 0.02, warn: 0.1, alert: 0.25 }),
        choice('real_harga', 'Realisasi harga jual dibanding triwulan lalu', HARGA, { realizes: 'eksp_harga' }),
        choice('keuangan', 'Kondisi keuangan (likuiditas)', ['Baik', 'Normal', 'Buruk'], { ordinal: true, score: [1, 0, -1] }),
        choice('kredit', 'Akses kredit perbankan', ['Mudah', 'Normal', 'Sulit'], { ordinal: true, score: [1, 0, -1] }),
        choice('eksp_usaha', 'Perkiraan kegiatan usaha triwulan depan', NAIK, { last: 0 }),
        choice('eksp_harga', 'Perkiraan harga jual triwulan depan', HARGA),
        text('catatan', 'Catatan kondisi usaha')
      ],
      scenario: { real_usaha: 2, kapasitas: 58, tenaga_kerja: 2400, real_harga: 1, keuangan: 1, kredit: 1, eksp_usaha: 1, eksp_harga: 1, catatan: 'Pesanan ekspor turun.' },
      inject: { drop: 'kredit', swap: ['eksp_usaha', 'eksp_harga'], shift: 'kapasitas', flip: 'real_usaha' },
      checklist: [['Enumerator', 'Mewawancarai pejabat yang memahami kondisi usaha (keuangan atau operasional)']],
      risks: ['Narasumber bukan pengambil keputusan', 'Data tenaga kerja termasuk outsourcing', 'Perusahaan merger atau tutup'],
      cards: ['Narasumber hanya staf administrasi', 'Perusahaan sedang merger', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'shpr-primer', group: 'SHPR', name: 'SHPR Primer', freq: 'Triwulanan',
      period: 'Triwulan IV 2026', prevLabel: 'triwulan lalu', qPeriod: 'triwulan ini', histLen: 9,
      respType: 'Pengembang perumahan', channels: ['face_to_face', 'online_self_fill', 'face_to_face', 'phone'],
      pitfalls: ['Harga tanpa diskon, kecuali diskon berlaku untuk semua pembeli', 'Unit terjual dihitung sejak pembayaran uang muka (DP)'],
      tujuan: 'Memperoleh harga jual rumah baru per tipe, penjualan, dan sumber pembiayaan untuk menyusun indeks harga properti residensial primer.',
      respondents: respondents('Pengembang', [['Kab. Bekasi'], ['Kota Depok'], ['Kab. Tangerang'], ['Kab. Bogor'], ['Kota Bekasi', 'Cadangan', true]]),
      reasons: REASONS_BIZ,
      groups: [{ id: 'bayar', label: 'cara pembayaran' }],
      items: [
        num('harga_kecil', 'Harga rumah tipe kecil', 'Rp juta/unit', 450, { vol: 0.006, up: 0.12, down: 0.01, hint: 'Harga rumah baru hampir tidak pernah turun. Penurunan biasanya berarti promo, tipe berbeda, atau lokasi berbeda.' }),
        num('harga_menengah', 'Harga rumah tipe menengah', 'Rp juta/unit', 850, { vol: 0.006, up: 0.12, down: 0.01 }),
        num('harga_besar', 'Harga rumah tipe besar', 'Rp juta/unit', 1650, { vol: 0.006, up: 0.12, down: 0.01 }),
        num('unit_terjual', 'Unit terjual triwulan ini (sejak DP)', 'unit', 38, { vol: 0.15, up: 1.0, down: 0.6 }),
        num('unit_dibangun', 'Unit dibangun triwulan ini', 'unit', 55, { vol: 0.1, warn: 0.3, alert: 0.6 }),
        pct('kpr', 'Pembayaran melalui KPR', 75, { vol: 0, group: 'bayar' }),
        pct('tunai_bertahap', 'Pembayaran tunai bertahap', 17, { vol: 0, group: 'bayar' }),
        pct('tunai_keras', 'Pembayaran tunai keras', 8, { vol: 0, group: 'bayar' }),
        choice('eksp_harga', 'Perkiraan harga triwulan depan', HARGA, { last: 0 }),
        choice('hambatan', 'Faktor penghambat utama', ['Suku bunga KPR', 'Uang muka', 'Perizinan', 'Harga bahan bangunan', 'Lainnya'], { last: 0 })
      ],
      scenario: { harga_kecil: 430, harga_menengah: 860, harga_besar: 1660, unit_terjual: 70, unit_dibangun: 55, kpr: 75, tunai_bertahap: 17, tunai_keras: 8, eksp_harga: 0, hambatan: 0 },
      inject: { drop: 'unit_dibangun', swap: ['harga_menengah', 'harga_besar'], shift: 'harga_kecil', flip: 'eksp_harga' },
      checklist: [['Enumerator', 'Memastikan tipe rumah (luas bangunan) sama dengan periode lalu']],
      risks: ['Tipe rumah berganti', 'Harga promo atau diskon', 'Proyek habis terjual'],
      cards: ['Tipe kecil sudah sold out', 'Pengembang memberi harga promo', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'shpr-sekunder', group: 'SHPR', name: 'SHPR Sekunder', freq: 'Triwulanan',
      period: 'Triwulan IV 2026', prevLabel: 'triwulan lalu', qPeriod: 'triwulan ini', histLen: 9,
      respType: 'Agen properti', channels: ['face_to_face', 'phone', 'face_to_face', 'face_to_face'],
      pitfalls: ['Rumah utama dibandingkan dengan 3 pembanding yang sebanding', 'Bedakan harga penawaran dan harga transaksi'],
      tujuan: 'Memperoleh harga transaksi rumah bekas per tipe dan aktivitas pasar sekunder untuk indeks harga properti residensial sekunder.',
      respondents: respondents('Agen properti', [['Jakarta Selatan'], ['Jakarta Timur'], ['Kota Depok'], ['Kota Tangerang'], ['Jakarta Barat', 'Cadangan', true]]),
      reasons: REASONS_BIZ,
      items: [
        num('harga_kecil', 'Harga transaksi rumah tipe kecil', 'Rp juta/unit', 520, { vol: 0.008, warn: 0.04, alert: 0.08, sticky: true }),
        num('harga_menengah', 'Harga transaksi rumah tipe menengah', 'Rp juta/unit', 980, { vol: 0.008, warn: 0.04, alert: 0.08, sticky: true, hint: 'Pastikan ini harga transaksi, bukan harga penawaran di iklan.' }),
        num('harga_besar', 'Harga transaksi rumah tipe besar', 'Rp juta/unit', 1900, { vol: 0.008, warn: 0.04, alert: 0.08, sticky: true }),
        num('jml_transaksi', 'Jumlah transaksi triwulan ini', 'unit', 12, { vol: 0.2, warn: 0.4, alert: 0.8 }),
        num('lama_terjual', 'Rata-rata lama terjual', 'bulan', 5, { vol: 0.08, warn: 0.3, alert: 0.6, round: 0.5 }),
        pct('selisih_tawar', 'Selisih harga penawaran dan transaksi', 8, { vol: 1, warnPP: 4 }),
        choice('eksp_harga', 'Perkiraan harga triwulan depan', HARGA)
      ],
      scenario: { harga_kecil: 525, harga_menengah: 1100, harga_besar: 1910, jml_transaksi: 11, lama_terjual: 5, selisih_tawar: 15, eksp_harga: 1 },
      inject: { drop: 'lama_terjual', swap: ['harga_kecil', 'harga_menengah'], shift: 'jml_transaksi', flip: 'eksp_harga' },
      checklist: [['Enumerator', 'Membedakan harga penawaran dan harga transaksi']],
      risks: ['Agen menyebut harga iklan', 'Transaksi sedikit', 'Lokasi transaksi di luar wilayah'],
      cards: ['Agen hanya tahu harga iklan', 'Tidak ada transaksi tipe besar', 'Responden menolak', 'Ajakan isi saja']
    },
    {
      id: 'ppkom', group: 'PPKom', name: 'Perkembangan Properti Komersial', freq: 'Triwulanan',
      period: 'Triwulan IV 2026', prevLabel: 'triwulan lalu', qPeriod: 'triwulan ini', histLen: 9,
      respType: 'Pengelola gedung perkantoran', channels: ['face_to_face', 'phone', 'online_self_fill', 'face_to_face'],
      pitfalls: ['Catat achieved price (harga tercapai), bukan harga penawaran', 'Tarif sewa dasar di luar service charge'],
      tujuan: 'Memperoleh tarif sewa, tingkat hunian, dan pasokan ruang perkantoran untuk memantau perkembangan properti komersial.',
      respondents: respondents('Gedung kantor', [['CBD, Jakarta Selatan'], ['CBD, Jakarta Pusat'], ['Non-CBD, Jakarta Selatan'], ['Non-CBD, Jakarta Barat'], ['CBD, Jakarta Pusat', 'Cadangan', true]]),
      reasons: REASONS_BIZ,
      items: [
        num('sewa', 'Tarif sewa', 'Rp ribu/m²/bln', 185, { vol: 0.005, warn: 0.05, alert: 0.1, sticky: true }),
        num('service_charge', 'Service charge', 'Rp ribu/m²/bln', 95, { vol: 0.005, warn: 0.05, alert: 0.1 }),
        pct('hunian', 'Tingkat hunian', 74, { vol: 1, warnPP: 5, hint: 'Tanyakan penyewa besar yang masuk atau keluar triwulan ini.' }),
        num('luas_sewa', 'Luas ruang tersewakan', 'm²', 42000, { vol: 0, warn: 0.02, alert: 0.1, round: 100, hint: 'Luas gedung hampir tidak berubah kecuali ada perluasan atau alih fungsi lantai.' }),
        choice('eksp_sewa', 'Perkiraan tarif sewa triwulan depan', HARGA),
        choice('eksp_hunian', 'Perkiraan tingkat hunian triwulan depan', NAIK),
        text('kendala', 'Catatan pasar sewa')
      ],
      scenario: { sewa: 185, service_charge: 95, hunian: 62, luas_sewa: 48000, eksp_sewa: 1, eksp_hunian: 2, kendala: 'Satu penyewa besar pindah ke gedung baru.' },
      inject: { drop: 'service_charge', swap: ['sewa', 'service_charge'], shift: 'luas_sewa', flip: 'eksp_hunian' },
      checklist: [['Enumerator', 'Menanyakan tarif sewa dasar, di luar service charge']],
      risks: ['Tarif sewa termasuk service charge', 'Data hunian belum diperbarui', 'Pengelola baru'],
      cards: ['Pengelola memberi tarif termasuk service charge', 'Gedung sedang renovasi lantai', 'Responden menolak', 'Ajakan isi saja']
    }
  ];

  // ---------- Deterministic history ----------

  function rng(seed) {
    var h = 1779033703 ^ seed.length;
    for (var i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }

  function roundTo(v, step) {
    var r = Math.round(v / step) * step;
    return Number(r.toFixed(step < 1 ? 1 : 0));
  }

  function respFactor(s, rid) {
    if (rid === 'r1') return 1;
    return 1 + (rng(s.id + rid)() - 0.5) * 0.08;
  }

  var cache = {};

  // Values for past periods, oldest first; the last element is the previous period.
  function history(s, rid, item) {
    var key = s.id + '|' + rid + '|' + item.id;
    if (cache[key]) return cache[key];
    var r = rng(key), n = s.histLen, out = [];
    if (item.type === 'text') return (cache[key] = []);
    if (item.type === 'choice') {
      var max = item.options.length - 1;
      var v = rid === 'r1' ? item.last : Math.min(max, Math.max(0, item.last + (r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0)));
      for (var i = 0; i < n; i++) {
        out.unshift(v);
        if (r() < 0.3) v = Math.min(max, Math.max(0, v + (r() < 0.5 ? -1 : 1)));
      }
      return (cache[key] = out);
    }
    var step = item.round || 1;
    var cur = item.base * respFactor(s, rid);
    for (var j = 0; j < n; j++) {
      out.unshift(item.type === 'percent' ? Math.min(100, Math.max(0, roundTo(cur, step))) : roundTo(cur, step));
      cur = item.type === 'percent' ? cur - (r() - 0.5) * 2 * item.vol : cur / (1 + (r() - 0.5) * 2 * item.vol);
    }
    return (cache[key] = out);
  }

  // Current-period answers for respondents other than r1 (collected by another enumerator).
  function peerAnswer(s, rid, item) {
    var h = history(s, rid, item), last = h[h.length - 1], r = rng('now|' + s.id + rid + item.id);
    if (item.type === 'text') return null;
    if (item.type === 'choice') return last;
    var step = item.round || 1;
    if (item.type === 'percent') return Math.min(100, Math.max(0, roundTo(last + (r() - 0.5) * 2 * item.vol, step)));
    var unit = item.units ? item.units[0] : null;
    var v = roundTo(last * (1 + (item.trend || 0) + (r() - 0.5) * item.vol), step);
    return unit ? [v, unit] : v;
  }

  // Fill in derived fields (question text, defaults) once.
  SURVEYS.forEach(function (s) {
    var ch = s.channels || ['face_to_face'];
    s.respondents.forEach(function (r, i) {
      r.channel = r.channel || ch[i % ch.length];
      r.difficulty = r.difficulty || [1, 2, 3, 2, 1, 3][i % 6];
    });
    s.pitfalls = s.pitfalls || [];
    s.periods = [s.qPeriod, s.prevLabel];
    s.items.forEach(function (it) {
      if (it.required == null) it.required = it.type !== 'text';
      if (!it.q) {
        if (it.type === 'price') it.q = 'Berapa harga ' + it.label.toLowerCase() + ' ' + UNITS[it.units[0]].label + ' ' + s.qPeriod + '?';
        else if (it.type === 'number') it.q = 'Berapa ' + it.label.charAt(0).toLowerCase() + it.label.slice(1) + ' ' + s.qPeriod + '?';
        else if (it.type === 'percent') it.q = 'Berapa persen ' + it.label.charAt(0).toLowerCase() + it.label.slice(1) + '?';
        else if (it.type === 'choice') it.q = it.label + '?';
        else it.q = it.label;
      }
      if (it.min == null && it.type !== 'choice' && it.type !== 'text') it.min = it.type === 'percent' ? 0 : it.base * 0.2;
      if (it.max == null && it.type !== 'choice' && it.type !== 'text') it.max = it.type === 'percent' ? 100 : it.base * 4;
    });
  });

  window.SF_SURVEYS = {
    list: SURVEYS,
    byId: function (id) { return SURVEYS.filter(function (s) { return s.id === id; })[0]; },
    UNITS: UNITS,
    CHANNEL: CHANNEL,
    CARDS: CARDS,
    BASE_CHECKLIST: BASE_CHECKLIST,
    history: history,
    peerAnswer: peerAnswer
  };
})();
