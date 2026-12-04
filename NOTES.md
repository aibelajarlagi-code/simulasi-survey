# Catatan Kerja Survey Enumerator

## Asal
- 4 Des 2026: folder ini dibuat dari Survey Floor (commit `85716c8` di `../survey-floor`) dengan `git archive`, jadi hanya file yang tercatat di git yang ikut. PIN produksi, daftar peserta asli, dan database lokal Survey Floor (`.wrangler/`) tidak ikut.
- Nama Worker dan database diganti menjadi `survey-enumerator`. `database_id` di `wrangler.jsonc` masih placeholder: isi setelah membuat database baru (README). Nama tampilan sementara "Survey Enumerator".

## Tujuan
Pelatihan enumerator dalam **triad antarpeserta**: tiga peserta bergantian menjadi enumerator, responden (memerankan persona), dan observer, sehingga dalam tiga ronde semua kebagian tiap peran. Tidak ada fasilitator atau aktor yang menilai saat wawancara; penilainya observer dari triad itu sendiri. Tidak ada supervisor, data entry, QC, serah terima, maupun kesalahan sisipan.

Simulasi dijalankan dua sesi:
- **Sesi 1 (kertas):** enumerator mencatat di kertas; responden memakai HP untuk panduan persona dan **menggeser sendiri** nomor pertanyaannya; observer mengisi form observasi di HP.
- **Sesi 2 (aplikasi):** enumerator mencatat di aplikasi; panduan responden **otomatis mengikuti** pertanyaan yang sedang dibuka enumerator (tetap bisa digeser manual); observer mengisi form observasi.

Setiap peserta punya 2 persona (satu untuk tiap sesi). Saat jadi responden ia diwawancarai sekali per sesi memakai persona sesi itu.

## Yang dipertahankan dari Survey Floor
- Masuk dengan kode event + kode tim + pilih nama; fasilitator masuk dengan PIN.
- Daftar responden, wawancara satu pertanyaan per layar, simpan otomatis dan cadangan di perangkat, skip logic.
- Mesin validasi bersama (`shared/validation.ts`): satuan, periode, anomali terhadap riwayat dan responden lain, alasan perubahan, "sama dengan periode kapan", tiga konfirmasi harga properti, grup persen 100%.
- Saran probing netral, jebakan istilah, penanda kualitas, bukti rekaman untuk wawancara telepon, foto bukti.
- Konten survei BI (PIHPS, SPH, SPE, SK, SKDU, SHPR, PPKom). Kartu aktor lama dibuang 4 Des karena konten ditulis ulang dari kuesioner 2026.
- Form observasi (simpan otomatis) dan rangkuman observasi per enumerator; pengisinya nanti peserta yang sedang jadi observer.
- Panel fasilitator: setup event, impor CSV peserta, fase, pantauan, cetak kartu kode dan cadangan kertas, layar proyektor.
- Skor akurasi (terhadap kunci jawaban) dan skor probing (dari observasi).

## Yang dibuang
- Peran `pm_supervisor`, `data_entry`, `qc_officer` dan layarnya: Rencana Lapangan, Input Data, Quality Control, Keputusan Lapangan (kartu inject), Audit Data dan komitmen.
- Serah terima (`handoffs`, `holder`), query QC, routing slip, versi `handoff`/`edit`/`qc_correction`.
- Mesin injeksi kesalahan (`worker/lib/injection.ts`, `injection_rules`, `seed/injection_rules`) dan pengungkapan (Ungkap).
- Mode kertas lama (dibuat untuk data entry) dan perbandingan kertas vs aplikasi. Sesi 1 kertas yang baru dibangun ulang di Tahap 2–3.
- Ganti peran/tim untuk satu orang dua akun (peran kini ditentukan oleh rotasi triad).

## Rencana tahap
1. ✅ **Pangkas peran dan alur.** (selesai 4 Des) Hapus rute, layar, tabel, dan tes untuk peran non-enumerator, serah terima, injeksi, audit, mode kertas lama, keputusan, rencana lapangan, dan ganti peran. Skema disederhanakan (belum ada data produksi). Semua tes tersisa lulus.
2. ✅ **Triad, ronde, dan impor peserta.** (selesai 4 Des) CSV fasilitator: nama, lembaga, survei, nomor triad, kode persona sesi 1 dan sesi 2. Fase: Persiapan → Sesi 1 ronde 1–3 → Sesi 2 ronde 1–3 → Umpan balik → Selesai. Rotasi peran dihitung otomatis. Beranda peserta menampilkan perannya di ronde berjalan dan pasangan triadnya.
3. ✅ **Layar responden (panduan persona).** (selesai 4 Des) Halaman `/panduan`: profil persona, lalu satu pertanyaan per layar berisi jawaban persona, tips cara menjawab sesuai jenis pertanyaan, nilai periode lalu, dan catatan per pertanyaan bila ada. Urutan mengikuti skip logic jawaban persona. Sesi 1 digeser sendiri (tombol, geser jari, atau daftar lompat); Sesi 2 mengikuti pertanyaan yang sedang dibuka enumerator (tarik data tiap 4 detik), bisa pindah manual lalu kembali mengikuti.
4. ✅ **Observer antarpeserta.** (selesai 4 Des) Peserta yang jadi observer membuka "Isi form observasi" dari Beranda atau menu Observasi. Formnya sama dengan lembar observer staf: indikator Ya/Tidak/Tidak berlaku dengan catatan, hitungan pertanyaan mengarahkan dan probe netral, catatan umum, tersimpan otomatis dengan cadangan di HP. Form bisa diisi sebelum enumerator mulai dan dilengkapi setelah ronde selesai, selama Sesi 1/Sesi 2 berjalan. Hanya ronde tempat ia jadi observer yang sudah dimulai. Lembar peserta ikut masuk rangkuman observasi fasilitator dan skor probing.
5. ✅ **Umpan balik.** (selesai 4 Des) Di fase Umpan balik (dan Selesai) peserta membuka "Lihat umpan balik" dari Beranda: ketepatan Sesi 1 vs Sesi 2, lalu per wawancara yang ia lakukan sebagai enumerator: jawaban yang dicatat di samping jawaban persona, tanda Tepat/Perlu dicek, penjelasan jenis kesalahan, catatan persona per pertanyaan, dan lembar observer (hitungan, indikator bertanda Tidak beserta catatannya, catatan umum). Awalnya hanya jawaban yang perlu dicek; tombol "Semua pertanyaan" menampilkan semuanya.
6. ✅ **Skor, dasbor, ekspor.** (selesai 4 Des) Skor per peserta: akurasi (wawancara yang dikirim sebagai enumerator) dan netralitas/probing (lembar observer), masing-masing dengan Sesi 1 (kertas) vs Sesi 2 (aplikasi). Dasbor fasilitator: tabel peserta (urut total, kelompok, atau nama), penghargaan individu (paling akurat, probing terbaik; seri dibagi) yang bisa diumumkan di proyektor, rekap rata-rata per lembaga dan per survei. Tidak ada peringkat kelompok. Ekspor CSV: skor peserta, lembaga, survei (dengan kolom per sesi), ditambah data lengkap seperti sebelumnya. Peserta melihat skornya sendiri di halaman Umpan balik.
7. **Konten dan uji.** 2 persona per peserta, uji perangkat, deploy ke database sendiri. Konten pertanyaan sudah lengkap (4 Des, 24 survei); tiap survei punya 4 persona berkunci jawaban (r1–r4), cukup untuk triad tetapi tim berempat akan mengulang persona di sesi 2. Jumlah persona akhir menunggu keputusan terbuka 8.
   - 4 Des, sudah: uji waktu CPU dengan data penuh (`npm run check:cpu`). Dasbor skor tadinya ±15 ms untuk 42 peserta (lewat batas 10 ms), kini ±0,5 ms karena skor per wawancara dan per lembar observer disimpan saat data masuk (migrasi 0002). Ekspor data lengkap tadinya ±16 ms, kini diunduh per kelompok lalu digabung di browser. E2E kini berjalan di layar HP 360 px dengan sentuhan (sebelumnya tanpa sengaja di ukuran desktop) dan memeriksa tidak ada geser ke samping di Beranda, panduan, form observasi, wawancara, dan umpan balik.
   - Belum: (a) uji di HP sungguhan oleh pemilik/fasilitator; (b) deploy ke Worker dan D1 sendiri, menunggu persetujuan pemilik; setelah deploy, cek "fetch failed" dan waktu CPU di dasbor Cloudflare; (c) jumlah persona akhir (keputusan terbuka 8).

## Keputusan terbuka
1. Tanggal pelatihan dan jumlah peserta (menentukan jumlah triad dan persona).
2. Survei mana saja yang dipakai? (4 Des: semua kecuali SHPR Sekunder, karena tidak ada di Riau.)
5. Format panduan persona per pertanyaan: siapa yang menulis dan isinya apa (jawaban + catatan cara memerankan)? (4 Des: mekanisme sudah dibuat. Sekarang panduan menampilkan jawaban, tips umum per jenis pertanyaan, nilai periode lalu, dan catatan per pertanyaan dari `clarifications` persona, yang saat ini masih jarang terisi. Tinggal diputuskan siapa yang menulis catatan cara memerankan per pertanyaan, dan untuk persona mana. Catatan yang sama juga tampil di umpan balik, jadi bisa dipakai untuk jebakan khusus persona, mis. "responden sengaja menyebut harga kemarin dulu".)
6. Nama aplikasi dan kode event (sementara: "Survey Enumerator", kode event seed masih `SF0611`).
7. Peserta memilih sendiri survei saat pertama masuk (isi nama, instansi, survei yang mau disimulasikan), usulan pemilik 4 Des. Ini mengubah alur Tahap 2 (sekarang fasilitator mengimpor CSV berisi survei dan kelompok). Perlu diputuskan: bagaimana kelompok/triad terbentuk bila peserta memilih sendiri, dan apakah impor CSV tetap ada?
8. Jumlah persona per survei (mis. SKDU: 10 persona sesi 1 + 10 persona sesi 2 bila tiap sektor dipakai triad sendiri). Pemilik akan menentukan di akhir; sementara 4 persona berkunci per survei.

## Keputusan yang sudah diambil
- 4 Des 2026: konten pertanyaan memakai seluruh pertanyaan kuesioner BI di zip "TOR & Kuesioner_Share" (disimpan di `../bahan-bi/`), bukan sebagian. SHPR Sekunder tidak dipakai (tidak ada di Riau).
- 4 Des 2026: SKDU 10 sektor dan PPKom 7 jenis properti masing-masing jadi survei sendiri. (SKDU: ±60–70% isi sama antarsektor; beda di bagian kondisi triwulan dan pilihan penyebab.)
- 4 Des 2026: tabel berbaris banyak (SHPR, PPKom, SPE): semua kolom ditanyakan, tetapi hanya untuk baris yang dimiliki persona; baris lain 'tidak ada'.
- 4 Des 2026: bagian identitas kuesioner ikut ditanyakan, dengan isian rekaan pada persona.
- 4 Des 2026: pelatihan di Riau; pasar, kota, alamat, dan komoditas persona disesuaikan dengan Riau. Angka tetap rekaan.
- 4 Des 2026: peserta tetap dikelompokkan per lembaga survei dan survei yang disimulasikan, hanya untuk analisis di belakang layar (tidak ada diskusi tim).
- 4 Des 2026: format triad antarpeserta (enumerator, responden, observer) bergiliran dalam 3 ronde; tidak ada fasilitator/aktor sebagai penilai saat wawancara.
- 4 Des 2026: dua sesi simulasi; sesi 1 enumerator memakai kertas, sesi 2 memakai aplikasi. Responden selalu memakai HP untuk panduan persona.
- 4 Des 2026: 2 persona per peserta; diwawancarai sekali per sesi.
- 4 Des 2026: panduan responden sesi 1 digeser sendiri, sesi 2 otomatis mengikuti enumerator.
- 4 Des 2026: lembaga, survei, triad, dan persona ditentukan lewat impor CSV oleh fasilitator; rotasi peran dihitung aplikasi.
- 4 Des 2026: satu survei per triad.
- 4 Des 2026: kunci jawaban dan umpan balik dibuka sekaligus di fase Umpan balik, bukan setelah tiap wawancara.
- 4 Des 2026: bila peserta tidak habis dibagi 3, sisanya masuk kelompok berempat dengan dua observer (tidak ada kelompok berdua). Kelompok berempat mendapat 4 ronde per sesi agar semua sempat jadi enumerator; triad tetap 3 ronde.
- 4 Des 2026 (dipilih pengembang, bisa diubah): SPE memakai bulan periode simulasi (realisasi Oktober 2026, perkiraan November 2026), bukan Januari/Februari seperti contoh di kuesioner. Kuesioner 2026 sudah menyebut bulan pembanding di kalimat pertanyaan, jadi pilihan "bulan pembanding" SPE yang dulu ada tidak dipakai lagi (SK tetap memakainya).
- 4 Des 2026 (dipilih pengembang): Tim 8 (dulu SKDU) memakai SKDU Perdagangan, Tim 12 (dulu SHPR Sekunder) memakai PPKom Hotel, Tim 13 (dulu PPKom) memakai PPKom Perkantoran. Ini hanya data contoh; tim sebenarnya dari impor CSV.
- 4 Des 2026: form observasi peserta memakai 15 indikator Survey Floor apa adanya (`witness_indicators` di `seed/event.json`).
- 4 Des 2026 (dipilih pengembang): "jebakan yang terpicu" di umpan balik = jenis kesalahan yang dikenali otomatis per jawaban yang salah: angka periode lalu dicatat, satuan keliru, meleset kelipatan 10, tidak tersedia diisi angka (atau sebaliknya), pilihan berbeda, periode keliru, terlewat. Konten belum memuat jebakan khusus persona.
- 4 Des 2026 (dipilih pengembang): umpan balik menampilkan nama observer; wawancara yang belum dikirim saat sesi ditutup dinilai dari isian terakhir yang tersimpan, dengan keterangan "belum dikirim". Penilaian benar/salah sama dengan skor akurasi (toleransi ±2%, teks bebas tidak dinilai).
- 4 Des 2026: penghargaan untuk individu (enumerator paling akurat, probing terbaik), tanpa peringkat kelompok; rekap per lembaga dan survei hanya untuk analisis fasilitator. Komponen skor: akurasi dan netralitas/probing, bobot sama.
- 4 Des 2026: peserta melihat skornya sendiri (akurasi dan probing, Sesi 1 vs Sesi 2) di halaman Umpan balik, tidak skor orang lain. Skor resmi hanya dari wawancara yang dikirim.
- 4 Des 2026: jawaban kertas Sesi 1 diketik enumerator ke aplikasi setelah wawancara, agar akurasi kertas (Sesi 1) dan aplikasi (Sesi 2) bisa dibandingkan.
- 4 Des 2026 (dipilih pengembang, aturan keamanan): panduan hanya memuat kunci jawaban persona yang diperankan peserta di sesi berjalan, dan hanya saat Sesi 1/Sesi 2. Bila peserta pernah mewawancarai persona yang sama dan wawancaranya belum dikirim (mis. jawaban kertas Sesi 1 belum diketik), panduan ditutup sampai wawancara itu dikirim, agar kunci tidak bocor ke catatannya sendiri.

## Deploy
- Belum pernah dideploy. Langkah membuat Worker dan database sendiri ada di README.

## Log sesi
- 4 Des: Tahap 7 sebagian. Uji CPU, skor tersimpan saat kirim (migrasi 0002: jalankan `npm run db:migrate` untuk D1 lokal), ekspor per kelompok, E2E di 360 px. Tes: 159 unit/API/UI lulus, 1 E2E lulus, uji CPU lulus, typecheck, lint, dan format bersih. Menunggu: persetujuan deploy, uji HP sungguhan, keputusan 8.
- 4 Des: Tahap 6 selesai. Rumus skor ditulis ulang (`worker/lib/scoring.ts`: per peserta per sesi, rekap lembaga/survei, penghargaan individu); dasbor `/skor`, proyektor penghargaan, ekspor `scores.csv?kind=individuals|partners|surveys`; skor sendiri di `/feedback`. Lembar observer pada wawancara yang tidak pernah dimulai tidak dihitung. Perlu dicek di Tahap 7: waktu CPU `/facilitator/scores` dengan data penuh (semua jawaban acara dimuat tiap 30 detik selama dasbor terbuka). Tes: 158 unit/API/UI lulus, 1 E2E lulus, typecheck, lint, dan format bersih.
- 4 Des: Tahap 5 selesai. API `/feedback` (hanya fase Umpan balik/Selesai, hanya wawancara milik pemanggil), pengenal jenis kesalahan `worker/lib/feedback.ts`, layar `/umpan-balik`. Tes: 153 unit/API/UI lulus, 1 E2E (sampai enumerator membuka umpan balik) lulus, typecheck, lint, dan format bersih.
- 4 Des: Tahap 4 selesai. API `/observe` (daftar ronde yang diamati) dan `PUT /observe/:sesi/:ronde`; form observasi staf dipakai ulang untuk peserta; tab Observasi di menu peserta. Bila observer menyimpan sebelum enumerator mulai, baris wawancara dibuat berstatus `draft` dan baru jadi "berjalan" saat enumerator menekan Mulai. Lembar observer tidak terbaca enumerator (dibuka di Tahap 5). Tes: 143 unit/API/UI lulus, 1 E2E (observer mengisi form di tiap ronde Sesi 1) lulus, typecheck, lint, dan format bersih.
- 4 Des: Tahap 3 selesai. API `/guide` (isi panduan) dan `/guide/follow` (posisi enumerator, ringan untuk paket gratis), layar `/panduan`, tombol "Buka panduan persona" di Beranda. Satu responden yang mengikuti selama 30 menit memakai ±450 permintaan. Catatan teknis: server dev lokal sesekali mencatat "fetch failed" antara Vite dan Worker lokal (Worker sendiri tidak error); aplikasi kini mengulang permintaan yang gagal sementara, dan layar error Vite dimatikan di mode dev. Perlu dicek lagi di Cloudflare sungguhan (Tahap 7). Tes: 135 unit/API/UI lulus, 1 E2E (tiga ronde Sesi 1 + panduan mengikuti enumerator di Sesi 2) lulus, typecheck, lint, dan format bersih.
- 4 Des: konten pertanyaan ditulis ulang dari zip kuesioner BI 2026: 24 survei (PIHPS 3, SPH, SPE, SK, SKDU 10 sektor, SHPR Primer, PPKom 7 jenis), seluruh pertanyaan, latar Riau, 4 persona berkunci per survei. Pertanyaan pilihan ganda dan isian "Lainnya, sebutkan" didukung. Isi per survei di `scripts/content/*.mjs`; jalankan `node scripts/build-content.mjs && node scripts/apply-probes.mjs && node scripts/render-questions.mjs`, lalu `npm run db:reset`. Daftar lengkap ada di `docs/usulan-pertanyaan-bi.md`. Survei panjang (SPE 195, SPH 157, SHPR 128 pertanyaan) memakai pertanyaan pembuka agar hanya baris milik responden yang muncul (persona SPH menjawab 16–50, SPE 43–93). Tes: lihat laporan akhir sesi.
- 4 Des: folder dibuat dari Survey Floor, konfigurasi dipisahkan, dokumen asal dipindah ke `docs/asal-survey-floor/`.
- 4 Des: keputusan format triad dicatat, rencana tahap disusun ulang (7 tahap). Tahap 1 dimulai.
- 4 Des: Tahap 2 selesai. Fase acara: Persiapan → Sesi 1 (kertas) → Sesi 2 (aplikasi) → Umpan balik → Selesai, dengan ronde 1–3 (sampai 4 bila ada tim berempat) yang dipindah fasilitator di Panel > Fase. Rotasi: kursi r mewawancarai kursi berikutnya, sisanya observer (`shared/rotation.ts`). Impor CSV: nama, lembaga, survei, tim, persona 1, persona 2 (hanya nama wajib); sisa peserta jadi tim berempat; satu survei per tim; persona kosong diisi otomatis sehingga di sesi 2 tidak ada enumerator yang mewawancarai persona yang sudah ia kenal. Persona tanpa kunci jawaban tidak bisa dipakai. Beranda menampilkan peran di ronde berjalan dan persona yang diperankan; halaman Wawancara jadi jadwal per sesi/ronde. Ekspor CSV kini memuat survei, sesi, ronde, dan lembaga enumerator. Skema berubah lagi: jalankan `npm run db:reset`. Tes: 122 unit/API lulus, 1 E2E (tiga ronde bergiliran) lulus. Catatan teknis: saat E2E, server dev mencatat beberapa "fetch failed" tanpa memengaruhi hasil; diduga permintaan yang dibatalkan saat halaman dimuat ulang, perlu dicek di Tahap 7.
- 4 Des: Tahap 1 selesai. Worker dan tampilan dipangkas ke peran enumerator; skema D1 jadi satu migrasi; fase acara tinggal Persiapan → Wawancara → Selesai (diganti ronde di Tahap 2). Seed: 14 tim × 3 orang. Panel fasilitator: pantauan, fase, setup, mode latihan. Cetak kertas: kartu persona, lembar catatan, lembar observer. Skor: akurasi dan probing, per tim/individu/lembaga. Tes: 111 unit/API lulus, 1 E2E lulus, typecheck dan lint bersih. Database lokal lama perlu `npm run db:reset` sekali karena skema berubah.
