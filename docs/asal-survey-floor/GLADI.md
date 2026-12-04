# Gladi bersih dan uji perangkat (SPEC 10 poin 5–6)

Dilakukan oleh tim Belajarlagi, paling lambat H-3 (3 November 2026). Aplikasi produksi:
https://survey-floor.belajarlagi.workers.dev

## Sebelum gladi (fasilitator)

1. Jalankan `npm run seed:check`. Perbaiki semua KESALAHAN di `seed/` lalu seed ulang (lihat README).
2. Masuk sebagai fasilitator (kode event + PIN di `.wrangler/production-pin.txt`). Aplikasi membuka Panel.
3. Panel > Setup: periksa nama, tanggal, dan bobot skor. Impor CSV peserta gladi (kolom `nama, mitra, peran, tim`).
   Orang yang memegang dua peran atau dua tim ditulis dua baris (nama dan mitra sama); di aplikasi ia berganti lewat
   tombol peran di kanan atas. Untuk peserta acara: `node scripts/setup-peserta.mjs` (lihat NOTES.md).
4. Panel > Injeksi: tekan **Siapkan aturan semua tim**, pastikan status **Seimbang**.
5. Panel > Setup > **Cetak kartu kode tim**. Panel > Mode latihan > **Cetak cadangan kertas** (kartu persona untuk pemeran
   responden, lembar catatan per survei, checklist dan form observasi).

## Satu siklus penuh (14 perangkat)

| Fase (Panel > Fase) | Yang dicek |
| --- | --- |
| Persiapan | Semua orang masuk dengan kode tim. Pantauan menunjukkan 5/5 sudah masuk per tim. Supervisor menyimpan rencana dan menandai responden yang memakai **Kertas**. |
| Wawancara | Enumerator mewawancarai minimal 2 responden per tim dan menyerahkan ke data entry. Untuk responden kertas: enumerator mencatat di Lembar catatan, menekan **Lembar sudah diserahkan ke data entry**, lalu data entry mengetiknya di Input Data > **Lembar kertas untuk diketik** (coba tandai satu isian "kosong/tidak terbaca"). Coba matikan Wi-Fi di tengah wawancara: banner "Tidak ada koneksi" muncul, isian tetap ada, dan terkirim sendiri saat tersambung. |
| Input, QC, keputusan | Data entry meneruskan, QC menyetujui/menandai/query, enumerator menjawab query, supervisor memutuskan kartu inject dan menyetujui data akhir. Fasilitator mengirim kartu dan memberi nilai. |
| Audit | Tim mencari perubahan di linimasa, menambah temuan, supervisor mengirim. Fasilitator menekan **Ungkap** per tim. Tim melihat hasil pengungkapan dan mengisi komitmen. Fasilitator menilai komitmen. |
| Selesai | Dasbor Skor: tabel **Kertas vs aplikasi** terisi untuk kedua mode. Unduh CSV, cetak/PDF, buka layar proyektor penghargaan. Panel > Mode latihan > Unduh seluruh data. |

Lulus bila tidak ada isian yang hilang, tidak ada pesan kesalahan server, dan skor tampil untuk semua tim.
Setelah gladi: Panel > Mode latihan > **Reset data event**.

## Uji perangkat nyata

- iPhone (Safari) dan Android (Chrome), masing-masing minimal satu.
- Chrome DevTools > Network > "Slow 3G" dan mode hemat data: masuk, mengisi wawancara, mengirim.
- "Tambahkan ke Layar Utama" lalu buka tanpa sinyal: aplikasi tetap terbuka (data baru perlu sinyal).
- Teks terbaca tanpa zoom, tombol mudah ditekan, kamera untuk foto bukti berfungsi.

## Uji otomatis (pengembang)

- `npm test`: semua tes API, mesin validasi, dan tampilan.
- `npm run test:e2e`: satu tim lima peran di Chrome (server lokal; mereset data lokal).
- `npm run test:load`: 14 tim × 5 peran + 8 staf bersamaan (server lokal). Untuk produksi:
  `node scripts/load-test.mjs --url https://survey-floor.belajarlagi.workers.dev --pin <PIN> --yes`
  (mereset data event produksi; sekitar 2.400 permintaan dari kuota harian 100.000).
