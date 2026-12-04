#!/usr/bin/env node
// Petunjuk probing per pertanyaan (permintaan 6 Nov): laci probing dan petunjuk saat ada tanda oranye harus
// relevan dengan pertanyaannya. Sebelumnya semua pertanyaan memakai tiga kalimat umum yang sama dan petunjuk
// "merek lain" ikut muncul di survei non-harga. Menulis ulang `probe_hints` di seed/instruments/*.json:
//   neutral  pertanyaan probing yang netral (laci probing)
//   avoid    pertanyaan menggiring yang harus dihindari
//   note     catatan instrumen (yang lama dipertahankan)
//   same     baris kedua petunjuk saat angka berubah tajam ("apakah yang dimaksud sama?")
//   na       petunjuk saat responden tidak menjual / tidak tahu / tidak ada pasokan
//   tenx     petunjuk saat angka terlihat salah ketik atau di luar rentang
//   node scripts/apply-probes.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'seed', 'instruments');
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const UNIT = {
  kg: 'per kg',
  liter: 'per liter',
  bungkus: 'per bungkus',
  pack: 'per pack',
  tabung: 'per tabung',
  butir: 'per butir',
  porsi: 'per porsi',
  buah: 'per buah',
  gram: 'per gram',
  botol: 'per botol',
  m3: 'per m³',
  biji: 'per biji',
  batang: 'per batang',
  sak: 'per sak',
  kaleng: 'per kaleng',
  tiket: 'per tiket',
  m3air: 'per m³',
};

const READ_ALL = 'Bacakan semua pilihan jawaban, lalu biarkan responden memilih sendiri.';
const WHY = 'Apa yang membuat Bapak/Ibu menilai begitu?';

/** Retail or wholesale commodity prices (PIHPS Pasar Tradisional, PIHPS Pedagang Besar, SPH). */
function goodsPrice(s, q) {
  const item = low(q.label);
  const per = UNIT[q.unit_rule.std] ?? 'per satuan';
  const grosir = s.survey_key === 'pihps-pb';
  const produsen = s.survey_key === 'pihps-produsen';
  const when = s.survey_key === 'pihps-trad' ? 'hari ini' : produsen ? 'bulan ini' : 'minggu ini';
  return {
    neutral: [
      `Berapa harga jual ${item} ${per} ${when}?`,
      produsen
        ? 'Ini harga jual dari tempat produksi (sudah termasuk pajak), bukan harga eceran di pasar?'
        : grosir
          ? 'Ini harga jual ke pedagang eceran (harga grosir), bukan harga beli dari pemasok?'
          : 'Ini harga jual ke pembeli, bukan harga beli dari pemasok atau harga grosir?',
      'Jenis, kualitas, dan ukurannya sama dengan yang biasa dilaporkan?',
    ],
    avoid: [`Harga ${item} masih sama dengan ${s.meta.prev_label}, ya?`, `Pakai harga ${s.meta.prev_label} saja, ya?`],
    same: 'Apakah jenis, kualitas, dan ukurannya sama dengan sebelumnya?',
    na: ['Sejak kapan tidak menjual komoditas ini?', 'Apakah tersedia dengan kualitas atau merek lain?'],
    tenx: ['Bisa diulang angkanya, Bapak/Ibu?', `Itu harga ${per}, bukan per ons, per butir, atau per karung?`],
  };
}

/** Weekly supply volumes (PIHPS Data Pasokan). */
function supply(s, q) {
  const item = low(q.label);
  const liquid = q.unit_rule.std === 'kiloliterq';
  return {
    neutral: [
      `Berapa total pasokan ${item} yang masuk selama seminggu terakhir (Kamis sampai Rabu)?`,
      liquid
        ? 'Satuannya kiloliter atau liter? (1 kiloliter = 1.000 liter)'
        : 'Satuannya kuintal, ton, atau karung? (1 ton = 10 kuintal, 1 karung beras ±50 kg)',
      'Itu pasokan untuk pasar ini saja atau untuk semua pasar yang Bapak/Ibu layani?',
    ],
    avoid: [`Pasokannya masih sama dengan ${s.meta.prev_label}, ya?`, 'Sehari berapa? Nanti saya kalikan sendiri.'],
    same: 'Apakah satuan dan periodenya sama (seminggu, Kamis sampai Rabu)?',
    na: ['Apakah minggu ini memang tidak ada pasokan komoditas ini?', 'Sejak kapan pasokannya berhenti, dan kenapa?'],
    tenx: [
      'Bisa diulang angkanya, Bapak/Ibu?',
      liquid ? 'Itu dalam kiloliter atau liter?' : 'Itu dalam kuintal, ton, atau karung?',
    ],
  };
}

const PCT_TENX = ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam persen, ya?'];
const DONT_KNOW = [
  'Boleh diperkirakan kira-kira berapa?',
  'Apakah ada orang lain di tempat Bapak/Ibu yang lebih tahu angkanya?',
];

/** Hand-written hints for the non-commodity surveys, by survey and question key. */
const SPECIFIC = {
  'pihps-pb': {
    kategori: {
      neutral: [
        'Usaha Bapak/Ibu lebih banyak menjual ke siapa: pedagang eceran, agen, atau langsung ke konsumen?',
        'Barangnya diambil dari siapa: petani/produsen, distributor, atau importir?',
        READ_ALL,
      ],
      avoid: ['Bapak/Ibu distributor, kan?'],
    },
  },
  'pihps-pasokan': {
    penyebab_pasokan: {
      neutral: [
        'Apa yang membuat pasokan naik atau turun minggu ini?',
        'Apakah karena panen, cuaca, distribusi, atau permintaan?',
        'Komoditas mana yang paling terpengaruh?',
      ],
      avoid: ['Karena cuaca, ya?'],
    },
  },
  spe: {
    omzet_jan: {
      neutral: [
        'Berapa total omzet penjualan selama satu bulan penuh November 2026 (bulan lalu)?',
        'Angka ini dalam juta rupiah, ya? Bukan omzet per hari atau per minggu?',
        'Sudah termasuk semua gerai yang dilaporkan?',
      ],
      avoid: ['Kira-kira sama dengan bulan lalu, ya?', 'Sehari berapa? Nanti saya kalikan sendiri.'],
      same: 'Apakah gerai dan cakupan penjualannya sama dengan bulan lalu?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah untuk satu bulan penuh, ya?'],
    },
    omzet_feb: {
      neutral: [
        'Berapa perkiraan total omzet penjualan Desember 2026 (bulan ini)?',
        'Angka ini dalam juta rupiah untuk satu bulan penuh, ya?',
        'Apa yang membuat perkiraannya berbeda dari November?',
      ],
      avoid: ['Kira-kira sama dengan November, ya?'],
      same: 'Apakah gerai dan cakupan penjualannya sama dengan bulan lalu?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah untuk satu bulan penuh, ya?'],
    },
    alasan_omzet: {
      neutral: ['Apa penyebab utama omzet November naik atau turun dibanding Oktober?', READ_ALL],
      avoid: ['Karena musim liburan, ya?'],
    },
  },
  sk: {
    prop_konsumsi: {
      neutral: [
        'Dari penghasilan sebulan, kira-kira berapa persen yang dipakai untuk konsumsi (makan, transport, listrik, dan kebutuhan rutin)?',
        'Kalau lebih mudah, sebutkan rupiahnya dulu, nanti kita hitung persennya bersama.',
        'Total konsumsi, cicilan, dan tabungan harus 100%.',
      ],
      avoid: ['Konsumsi sekitar 70%, ya, seperti kebanyakan orang?'],
      same: 'Apakah yang dihitung tetap penghasilan rumah tangga sebulan?',
      na: DONT_KNOW,
      tenx: PCT_TENX,
    },
    prop_cicilan: {
      neutral: [
        'Kira-kira berapa persen penghasilan sebulan yang dipakai untuk membayar cicilan atau utang?',
        'Cicilan apa saja yang sedang berjalan: rumah, kendaraan, atau pinjaman lain?',
        'Total konsumsi, cicilan, dan tabungan harus 100%.',
      ],
      avoid: ['Tidak ada cicilan, kan?'],
      same: 'Apakah yang dihitung tetap penghasilan rumah tangga sebulan?',
      na: DONT_KNOW,
      tenx: PCT_TENX,
    },
    prop_tabungan: {
      neutral: [
        'Setelah konsumsi dan cicilan, kira-kira berapa persen penghasilan yang disisihkan atau ditabung?',
        'Sisanya biasanya ditabung di mana, atau habis untuk kebutuhan lain?',
        'Total konsumsi, cicilan, dan tabungan harus 100%.',
      ],
      avoid: ['Sisanya ditabung semua, ya?'],
      same: 'Apakah yang dihitung tetap penghasilan rumah tangga sebulan?',
      na: DONT_KNOW,
      tenx: PCT_TENX,
    },
  },
  skdu: {
    real_usaha: {
      neutral: ['Dibandingkan triwulan lalu, kegiatan usaha triwulan ini naik, tetap, atau turun?', WHY],
      avoid: ['Usahanya lancar seperti biasa, ya?'],
    },
    nilai_jual: {
      neutral: [
        'Dibandingkan triwulan lalu, total nilai penjualan triwulan ini naik, tetap, atau turun?',
        'Apa penyebab utamanya: volume, harga, atau pelanggan baru?',
      ],
      avoid: ['Penjualannya naik, kan?'],
    },
    eksp_nilai_jual: {
      neutral: [
        'Untuk triwulan depan, total nilai penjualan diperkirakan naik, tetap, atau turun dibanding triwulan ini?',
        'Apa yang membuat Bapak/Ibu memperkirakan begitu?',
      ],
      avoid: ['Perkiraannya sama dengan triwulan lalu, ya?'],
    },
    real_harga: {
      neutral: [
        'Dibandingkan triwulan lalu, rata-rata harga jual produk naik, tetap, atau turun?',
        'Apa penyebabnya: biaya bahan baku, kurs, atau persaingan?',
      ],
      avoid: ['Harga jualnya tetap, ya?'],
    },
    inflasi_2026: {
      neutral: [
        'Menurut Bapak/Ibu, berapa persen kenaikan harga barang dan jasa secara umum sampai akhir 2026?',
        'Perkiraan ini untuk harga umum, bukan harga produk perusahaan sendiri, ya?',
      ],
      avoid: ['Sekitar target BI, 2,5%, ya?'],
      tenx: PCT_TENX,
    },
    upah_tren: {
      neutral: ['Dibandingkan triwulan lalu, upah karyawan naik, tetap, atau turun?', 'Untuk level jabatan mana saja?'],
      avoid: ['Upahnya tetap, ya?'],
    },
    upah_bawah: {
      neutral: [
        'Berapa rata-rata upah per bulan untuk karyawan di bawah level mandor?',
        'Ini gaji pokok ditambah tunjangan tetap, dalam juta rupiah per bulan?',
      ],
      avoid: ['Sama dengan UMP, ya?'],
      same: 'Apakah level jabatan dan komponen upahnya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah per bulan, ya?'],
    },
    upah_mandor: {
      neutral: [
        'Berapa rata-rata upah per bulan untuk karyawan setingkat mandor atau supervisor lapangan?',
        'Ini gaji pokok ditambah tunjangan tetap, dalam juta rupiah per bulan?',
      ],
      avoid: ['Sama dengan triwulan lalu, ya?'],
      same: 'Apakah level jabatan dan komponen upahnya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah per bulan, ya?'],
    },
    rencana_naik: {
      neutral: ['Apakah perusahaan berencana menaikkan upah dalam waktu dekat?', 'Kapan rencananya berlaku?'],
      avoid: ['Tidak ada rencana naik, kan?'],
    },
    rencana_naik_pct: {
      neutral: ['Kira-kira berapa persen rencana kenaikannya?', 'Kenaikan ini untuk semua level atau level tertentu?'],
      avoid: ['Sekitar 5%, ya?'],
      tenx: PCT_TENX,
    },
    margin: {
      neutral: [
        'Berapa persen margin keuntungan perusahaan saat ini?',
        'Margin dihitung dari keuntungan dibagi nilai penjualan, ya?',
      ],
      avoid: ['Sekitar 10%, ya?'],
      same: 'Apakah cara menghitung marginnya sama dengan sebelumnya?',
      tenx: PCT_TENX,
    },
    margin_min: {
      neutral: [
        'Berapa persen margin paling rendah yang masih bisa diterima perusahaan?',
        'Di bawah margin itu, apa yang biasanya dilakukan perusahaan?',
      ],
      avoid: ['Sama dengan margin sekarang, ya?'],
      tenx: PCT_TENX,
    },
  },
  'shpr-primer': {
    harga_kecil: priceHouse('tipe kecil'),
    harga_menengah: priceHouse('tipe menengah'),
    harga_besar: priceHouse('tipe besar'),
    unit_terjual: {
      neutral: [
        'Berapa unit yang terjual triwulan ini, dihitung dari yang sudah membayar DP?',
        'Apakah angka itu termasuk yang baru booking fee atau reservasi?',
      ],
      avoid: ['Kira-kira sama dengan triwulan lalu, ya?'],
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu jumlah unit, ya?'],
    },
    unit_dibangun: {
      neutral: [
        'Berapa unit yang dibangun triwulan ini, dihitung dari yang pondasinya sudah selesai?',
        'Apakah termasuk unit yang masih tahap rencana atau pematangan lahan?',
      ],
      avoid: ['Semua unit di siteplan dihitung, ya?'],
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu jumlah unit, ya?'],
    },
    tunai_keras: payShare('cash keras (lunas sekaligus)'),
    tunai_bertahap: payShare('cash bertahap'),
    kpr: payShare('KPR'),
    kenaikan_harga: {
      neutral: [
        'Secara rata-rata untuk semua tipe, berapa kenaikan atau penurunan harga rumah dibanding triwulan lalu?',
        READ_ALL,
      ],
      avoid: ['Naiknya lebih dari 10%, ya, seperti tipe kecil?'],
    },
    prospek: {
      neutral: ['Bagaimana prospek permintaan rumah triwulan depan: meningkat, normal, atau turun?', WHY],
      avoid: ['Prospeknya bagus, ya?'],
    },
    hambatan: {
      neutral: ['Apa faktor yang paling menghambat bisnis perumahan saat ini?', READ_ALL],
      avoid: ['Suku bunga KPR, ya?'],
    },
  },
  'shpr-sekunder': {
    tipe_rumah: {
      neutral: [
        'Berapa luas bangunan dan luas tanah rumah yang terjual (LB/LT)?',
        'Boleh dicek dari dokumen atau data listing?',
      ],
      avoid: ['Sekitar 180 meter, ya?'],
    },
    harga_penawaran: {
      neutral: [
        'Berapa harga yang ditawarkan atau diiklankan saat rumah mulai dipasarkan?',
        'Angka ini dalam juta rupiah, ya?',
      ],
      avoid: ['Laku di harga itu, ya?'],
      same: 'Apakah tipe, lokasi, dan kondisi rumahnya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah, ya?'],
    },
    harga_transaksi: {
      neutral: [
        'Berapa harga sepakat akhirnya, seperti yang tercatat di akta jual beli?',
        'Apakah sudah termasuk diskon atau hasil negosiasi?',
      ],
      avoid: ['Sama dengan harga penawarannya, ya?'],
      same: 'Apakah tipe, lokasi, dan kondisi rumahnya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah, ya?'],
    },
    harga_tanah: {
      neutral: [
        'Berapa harga tanah per meter persegi di kawasan ini?',
        'Kalau yang disebut harga total, berapa luas tanahnya supaya bisa dihitung per m²?',
      ],
      avoid: ['Harga tanahnya total berapa?'],
      same: 'Apakah kawasan yang dimaksud sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah per m², ya? Bukan harga total?'],
    },
    harga_bangunan: {
      neutral: [
        'Kira-kira berapa harga bangunan per meter persegi, di luar harga tanah?',
        'Angka ini dalam juta rupiah per m², ya?',
      ],
      avoid: ['Sama dengan biaya bangun baru, ya?'],
      same: 'Apakah kondisi dan spesifikasi bangunannya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah per m², ya?'],
    },
    kecepatan: {
      neutral: [
        'Sejak rumah mulai dipasarkan sampai terjual, berapa lama waktunya?',
        'Dihitung dari tanggal mulai dipasarkan, bukan dari saat pembeli datang, ya?',
      ],
      avoid: ['Lakunya cepat, ya?'],
    },
    konsumen: {
      neutral: ['Pembelinya bekerja sebagai apa?', READ_ALL],
      avoid: ['Pembelinya karyawan, ya?'],
    },
    cara_beli: {
      neutral: ['Pembeli membayar dengan cara apa: cash, cash bertahap, atau kredit/KPR?'],
      avoid: ['Pakai KPR, ya?'],
    },
    eksp_harga_rumah: {
      neutral: [
        'Kira-kira berapa harga rumah dengan tipe yang sama pada triwulan depan?',
        'Apa yang membuat Bapak/Ibu memperkirakan begitu?',
      ],
      avoid: ['Harganya tetap, ya?'],
      same: 'Apakah tipe dan lokasi rumah yang diperkirakan sama?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah, ya?'],
    },
    naik_harga_rumah: {
      neutral: ['Kira-kira berapa persen kenaikan harga rumah di kawasan ini dalam setahun ke depan?', WHY],
      avoid: ['Sekitar 5%, ya?'],
      tenx: PCT_TENX,
    },
    naik_harga_tanah: {
      neutral: ['Kira-kira berapa persen kenaikan harga tanah di kawasan ini dalam setahun ke depan?', WHY],
      avoid: ['Sama dengan kenaikan harga rumah, ya?'],
      tenx: PCT_TENX,
    },
  },
  ppkom: {
    luas_sewa: {
      neutral: [
        'Berapa luas ruang yang bisa disewakan per lantai (typical floor), dalam m²?',
        'Ini luas per lantai, bukan luas seluruh gedung, ya?',
      ],
      avoid: ['Luas seluruh gedung berapa?'],
      same: 'Apakah ada perluasan atau alih fungsi lantai sejak triwulan lalu?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu m² per lantai, ya?'],
    },
    sewa: {
      neutral: [
        'Berapa tarif sewa per m² per bulan saat ini, dalam ribu rupiah?',
        'Tarif ini belum termasuk service charge, ya?',
        'Apakah ada diskon atau masa bebas sewa untuk semua penyewa?',
      ],
      avoid: ['Tarifnya sama dengan triwulan lalu, ya?'],
      same: 'Apakah lantai, spesifikasi ruang, dan termin pembayarannya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam ribu rupiah per m² per bulan, ya?'],
    },
    service_charge: {
      neutral: [
        'Berapa service charge per m² per bulan, dalam ribu rupiah?',
        'Apa saja yang termasuk dalam service charge?',
      ],
      avoid: ['Service charge-nya tetap, ya?'],
      same: 'Apakah komponen service charge-nya sama dengan sebelumnya?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam ribu rupiah per m² per bulan, ya?'],
    },
    hunian: {
      neutral: [
        'Berapa persen ruang yang sudah tersewa saat ini?',
        'Apakah ada penyewa besar yang masuk atau keluar triwulan ini?',
      ],
      avoid: ['Penuh, ya?'],
      same: 'Apakah luas yang dihitung sama dengan sebelumnya?',
      tenx: PCT_TENX,
    },
    termin: {
      neutral: ['Penyewa biasanya membayar sewa setiap berapa lama?', READ_ALL],
      avoid: ['Bayarnya tahunan, ya?'],
    },
    hunian_tren: {
      neutral: [
        'Dibandingkan triwulan lalu, tingkat hunian naik, tetap, atau turun?',
        'Penyewa mana yang masuk atau keluar?',
      ],
      avoid: ['Huniannya stabil, ya?'],
    },
    sewa_tren: {
      neutral: [
        'Dibandingkan triwulan lalu, tarif sewa naik, tetap, atau turun?',
        'Apakah perubahannya berlaku untuk semua penyewa?',
      ],
      avoid: ['Tarifnya tetap, ya?'],
    },
    penyebab_sewa: {
      neutral: ['Apa penyebab utama perubahan tarif sewa?', READ_ALL],
      avoid: ['Karena inflasi, ya?'],
    },
    eksp_sewa_nilai: {
      neutral: [
        'Berapa perkiraan tarif sewa per m² per bulan pada triwulan depan, dalam ribu rupiah?',
        'Apa yang membuat Bapak/Ibu memperkirakan begitu?',
      ],
      avoid: ['Sama dengan sekarang, ya?'],
      same: 'Apakah lantai dan spesifikasi ruang yang diperkirakan sama?',
      tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam ribu rupiah per m² per bulan, ya?'],
    },
    eksp_hunian: {
      neutral: [
        'Untuk triwulan depan, tingkat hunian diperkirakan naik, tetap, atau turun?',
        'Apakah ada penyewa yang sudah konfirmasi masuk atau keluar?',
      ],
      avoid: ['Huniannya naik, ya?'],
    },
    pertimbangan: {
      neutral: ['Menurut Bapak/Ibu, apa pertimbangan utama penyewa memilih gedung ini?', READ_ALL],
      avoid: ['Karena lokasinya strategis, ya?'],
    },
  },
};

function priceHouse(type) {
  return {
    neutral: [
      `Berapa rata-rata harga rumah ${type} yang terjual triwulan ini, dalam juta rupiah per unit?`,
      'Ini harga yang benar-benar dibayar pembeli, bukan harga di brosur?',
      'Apakah ada diskon, cashback, atau bonus yang berlaku untuk semua pembeli?',
    ],
    avoid: [`Harga ${type} sama dengan brosur, ya?`, 'Harganya masih sama dengan triwulan lalu, ya?'],
    same: 'Apakah tipe, lokasi, dan spesifikasi rumahnya sama dengan triwulan lalu?',
    na: ['Apakah proyek ini memang tidak punya rumah tipe ini?', 'Kalau masih rencana, belum dihitung, ya.'],
    tenx: ['Bisa diulang angkanya, Bapak/Ibu?', 'Itu dalam juta rupiah per unit, ya?'],
  };
}

function payShare(way) {
  return {
    neutral: [
      `Dari unit yang terjual triwulan ini, berapa persen yang dibayar dengan ${way}?`,
      'Total cash keras, cash bertahap, dan KPR harus 100%.',
    ],
    avoid: ['Kebanyakan KPR, ya?'],
    same: 'Apakah yang dihitung tetap unit yang terjual triwulan ini?',
    tenx: PCT_TENX,
  };
}

/** SPE expectation questions (3, 6, 12 months), with follow-ups on the meaning of "tetap", size, and reasons. */
function spe(q) {
  const k = q.key;
  const horizon = (k.match(/_(3|6|12)/) ?? [])[1];
  const what = k.startsWith('eksp_jual') ? 'penjualan' : 'harga jual';
  const months = horizon ? `${horizon} bulan ke depan` : 'ke depan';
  if (k.startsWith('inflasi_')) {
    const year = k.slice(-4);
    return {
      neutral: [
        `Menurut Bapak/Ibu, berapa persen kenaikan harga barang dan jasa secara umum sampai akhir ${year}?`,
        'Perkiraan ini untuk harga umum, bukan harga di toko sendiri, ya?',
      ],
      avoid: ['Sekitar target BI, 2,5%, ya?'],
      tenx: PCT_TENX,
    };
  }
  if (k.endsWith('_tetap'))
    return {
      neutral: [`Yang Bapak/Ibu maksud "tetap" itu bagaimana: sama persis, atau berubah sedikit?`, READ_ALL],
      avoid: ['Tetap itu artinya tidak berubah sama sekali, ya?'],
    };
  if (k.endsWith('_pct'))
    return {
      neutral: [
        `Kira-kira berapa persen perubahan ${what} ${months}?`,
        'Persen ini dibandingkan dengan kondisi saat ini, ya?',
      ],
      avoid: ['Sekitar 5%, ya?'],
      tenx: PCT_TENX,
    };
  if (k.endsWith('_naik') || k.endsWith('_turun'))
    return {
      neutral: [`Apa alasan utama ${what} diperkirakan ${k.endsWith('_naik') ? 'naik' : 'turun'}?`, READ_ALL],
      avoid: ['Karena musim liburan, ya?'],
    };
  return {
    neutral: [
      'Sebutkan nama bulan dan tahunnya saat bertanya, dihitung dari bulan data (November 2026), bukan hanya "… bulan mendatang".',
      `Menurut Bapak/Ibu, bagaimana ${what} ${months} dibandingkan November 2026?`,
      READ_ALL,
      WHY,
    ],
    avoid: [`Perkiraan ${what}nya sama dengan bulan lalu, ya?`],
  };
}

/** SK attitude questions (5-point scale). The month dropdown asks which month "3/6 bulan" refers to. */
function skScale(q) {
  const future = /akan datang|perkiraan/i.test(q.text_verbatim);
  return {
    neutral: [
      'Sebutkan nama bulan dan tahun pembandingnya saat bertanya, bukan hanya "… bulan yang lalu" atau "… bulan yang akan datang".',
      READ_ALL,
      future ? 'Apa yang membuat Bapak/Ibu memperkirakan begitu?' : WHY,
    ],
    avoid: [
      future ? 'Perkiraannya membaik, ya?' : 'Sama saja dengan dulu, ya?',
      'Jawabannya sama dengan bulan lalu, ya?',
    ],
  };
}

function hintsFor(s, q) {
  const own = SPECIFIC[s.survey_key]?.[q.key];
  if (own) return own;
  if (s.survey_key === 'pihps-pasokan' && q.answer_type === 'number') return supply(s, q);
  if (q.answer_type === 'price') return goodsPrice(s, q);
  if (s.survey_key === 'spe' && /^(eksp_|inflasi_)/.test(q.key)) return spe(q);
  if (s.survey_key === 'sk' && q.answer_type === 'scale5') return skScale(q);
  // Questions without written hints keep the per-type defaults from scripts/content/lib.mjs.
  return null;
}

for (const cluster of ['pasar_harga', 'usaha_konsumen', 'properti']) {
  const file = join(root, `${cluster}.json`);
  const instruments = JSON.parse(readFileSync(file, 'utf8'));
  for (const s of instruments)
    for (const q of s.questions) {
      const h = hintsFor(s, q);
      if (!h) continue;
      q.probe_hints = { ...h, note: q.probe_hints?.note ?? null };
    }
  writeFileSync(file, JSON.stringify(instruments, null, 2) + '\n');
}
console.log('Petunjuk probing diperbarui untuk semua pertanyaan.');
