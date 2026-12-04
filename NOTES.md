# Catatan Kerja Survey Enumerator

## Asal
- 4 Des 2026: folder ini dibuat dari Survey Floor (commit `85716c8` di `../survey-floor`) dengan `git archive`, jadi hanya file yang tercatat di git yang ikut. PIN produksi, daftar peserta asli, dan database lokal Survey Floor (`.wrangler/`) tidak ikut.
- Nama Worker dan database diganti menjadi `survey-enumerator`. `database_id` di `wrangler.jsonc` masih placeholder: isi setelah membuat database baru (README). Nama tampilan sementara "Survey Enumerator".
- Isi kode saat ini **masih sama dengan Survey Floor** (lima peran, serah terima, injeksi, audit). Pemangkasan ke enumerator saja dikerjakan mulai Tahap 1 di bawah.

## Tujuan
Pelatihan enumerator: setiap peserta mewawancarai aktor responden (tatap muka atau telepon), mencatat jawaban di HP, dan mendapat umpan balik dari mesin validasi, observer, dan kunci jawaban. Tidak ada supervisor, data entry, QC, serah terima, maupun kesalahan sisipan.

## Yang dipertahankan dari Survey Floor
- Masuk dengan kode event + kode tim + pilih nama; fasilitator dan observer masuk dengan PIN.
- Daftar responden, wawancara satu pertanyaan per layar, simpan otomatis dan cadangan di perangkat, skip logic.
- Mesin validasi bersama (`shared/validation.ts`): satuan, periode, anomali terhadap riwayat dan responden lain, alasan perubahan, "sama dengan periode kapan", tiga konfirmasi harga properti, grup persen 100%.
- Saran probing netral, jebakan istilah, penanda kualitas, bukti rekaman untuk wawancara telepon, foto bukti.
- Konten survei BI (PIHPS, SPH, SPE, SK, SKDU, SHPR, PPKom) dan kartu aktor (`scripts/apply-actor-cards.mjs`).
- Form observasi oleh observer (simpan otomatis) dan rangkuman observasi per enumerator.
- Panel fasilitator: setup event, impor CSV peserta, fase, pantauan, cetak kartu kode dan cadangan kertas, layar proyektor.
- Skor akurasi (terhadap kunci jawaban) dan skor probing (dari observasi).

## Yang dibuang
- Peran `pm_supervisor`, `data_entry`, `qc_officer` dan layarnya: Rencana Lapangan, Input Data, Quality Control, Keputusan Lapangan (kartu inject), Audit Data dan komitmen.
- Serah terima (`handoffs`, `holder`), query QC, routing slip, versi `handoff`/`edit`/`qc_correction`.
- Mesin injeksi kesalahan (`worker/lib/injection.ts`, `injection_rules`, `seed/injection_rules`) dan pengungkapan (Ungkap).
- Mode kertas (dibuat untuk data entry) dan perbandingan kertas vs aplikasi.
- Ganti peran/tim untuk satu orang dua akun (bisa dipertahankan bila masih berguna, lihat keputusan terbuka).

## Rencana tahap (usulan, sesuaikan dengan jawaban keputusan terbuka)
1. **Pangkas peran dan alur.** Hapus rute, layar, tabel, dan tes untuk peran non-enumerator, serah terima, injeksi, audit, mode kertas. Satu migrasi baru membersihkan skema (atau mulai ulang dari migrasi awal yang disederhanakan, karena belum ada data produksi). Semua tes tersisa lulus.
2. **Bentuk sesi latihan.** Sesuaikan fase (misalnya Persiapan → Wawancara → Umpan balik → Selesai), Beranda enumerator, dan pembagian responden (tanpa supervisor yang menugaskan).
3. **Umpan balik untuk enumerator.** Setelah fasilitator membuka, enumerator melihat jawabannya dibandingkan kunci jawaban, jebakan yang terpicu, dan catatan observer. Ganti Audit Data dengan layar ini.
4. **Skor dan dasbor.** Skor per enumerator: akurasi, probing (observasi), kelengkapan; dasbor fasilitator dan layar proyektor disesuaikan.
5. **Konten dan peserta.** Survei yang dipakai, kartu aktor, impor peserta, uji perangkat, deploy ke database sendiri.

## Keputusan terbuka (tanyakan ke pemilik produk sebelum Tahap 1–2)
1. Tanggal pelatihan, jumlah peserta, dan jumlah aktor responden.
2. Survei mana saja yang dipakai (semua tujuh, atau sebagian)? Kartu aktor sama dengan Survey Floor atau baru?
3. Peserta bekerja sendiri-sendiri atau tetap berkelompok (tim) agar bisa dibandingkan dan diproyeksikan?
4. Berapa wawancara per enumerator, dan apakah satu aktor boleh diwawancarai beberapa enumerator (jawaban acuan sama)?
5. Kapan enumerator boleh melihat kunci jawaban: setelah tiap wawancara, atau sekaligus di sesi umpan balik?
6. Apakah observer (fasilitator/aktor) tetap mengisi form observasi?
7. Apakah ada penghargaan/peringkat, dan komponen skornya apa saja?
8. Perlu cadangan kertas (lembar catatan) atau semua wawancara di aplikasi?
9. Nama aplikasi dan kode event (sementara: "Survey Enumerator", kode event seed masih `SF0611`).

## Keputusan yang sudah diambil
- (belum ada)

## Deploy
- Belum pernah dideploy. Langkah membuat Worker dan database sendiri ada di README.

## Log sesi
- 4 Des: folder dibuat dari Survey Floor, konfigurasi dipisahkan, dokumen asal dipindah ke `docs/asal-survey-floor/`.
