# Catatan Kerja Survey Floor

## Status fase
| Fase | Status | Catatan |
| --- | --- | --- |
| 0. Bootstrap repo | Selesai | Git, React + Vite + TS + Tailwind, React Router, TanStack Query, ESLint, Prettier, Vitest, CI GitHub Actions, tema, `src/i18n/id.ts`. `npm run dev` dan `npm test` berjalan. |
| 1. Skema, aturan akses, seed | Selesai | 24 tabel D1 (`migrations/0001_initial.sql`), aturan akses di `worker/lib/access.ts`, RPC dasar (join, login staf, me, team, records, injection-rules, fase, Ungkap). Seed JSON di `seed/`. 28 tes lulus. |
| 2. Join dan Beranda Tim | Selesai | Layar masuk (kode event, kode tim, pilih nama), masuk staf dengan PIN + pilih tim, kerangka aplikasi dengan tab per peran, Beranda Tim (fase, 6 tahap dengan status, anggota, aktivitas), halaman tahap Terkunci. Polling Beranda 30 detik hanya saat layar aktif. |
| 3. Rencana Lapangan | Selesai | Supervisor mengisi tujuan, wilayah, pembagian responden ke enumerator, risiko (chip + teks), simpan draf, konfirmasi (lalu terkunci). Anggota lain membaca. Checklist per peran (hanya peran sendiri, nama penanda tercatat) di tabel `plan_checks`. |
| 4. Wawancara | Selesai | Daftar responden, satu pertanyaan per layar (Baca apa adanya), jumlah/satuan/periode/tidak tersedia, peringatan selisih periode lalu + tiga konfirmasi + alasan, "sama dengan periode kapan", laci probing, foto bukti, penanda kualitas, bukti rekaman telepon/online, simpan otomatis (server + cadangan perangkat), kirim -> record + versi `entry`. Form observer dengan indikator witness. Mesin validasi bersama di `shared/validation.ts`. |
| 5. Rantai serah terima | Selesai | Enumerator -> data entry -> QC -> supervisor dengan centang wajib (tabel `handoffs`), versi `handoff` per jawaban, edit data entry dan koreksi QC dengan alasan wajib, QC setujui/tandai/query, enumerator menjawab query (bisa mengoreksi), routing slip CSV (`qc_slips`), supervisor menyetujui data akhir. Kartu inject: fasilitator kirim per tim/serentak, supervisor memutuskan (pilihan + alasan), fasilitator menilai 1-4. Titik injeksi Fase 6: `handoffStatements` di `worker/lib/handoff.ts`. |
| 6. Mesin injeksi | Selesai | `worker/lib/injection.ts`: 4 aturan per tim disalin dari templat klaster saat serah terima pertama (1 enumerator -> DE, 2 DE -> QC, 1 QC -> supervisor), target dipilih dengan seed kode tim, mutasi SPEC 6 dijalankan di server saat serah terima. Versi `injected` menggantikan versi `handoff` dan tampil sebagai serah terima biasa sampai Ungkap. Ungkap menandai aturan `revealed`. |
| 7. Audit dan skor | Selesai | Layar Audit Data (`/audit`): linimasa per record dengan penanda "Nilai berubah", temuan tim (tambah, hapus, kirim oleh supervisor), hasil pengungkapan (ditangkap QC, ditemukan tim, presisi, recall), komitmen per peran dengan nilai fasilitator. Mesin skor `worker/lib/scoring.ts` (6 komponen SPEC 7, per tim, per individu, per mitra, 4 penghargaan) dan Dasbor Skor fasilitator (`/skor`). |
| 8. Panel fasilitator | Selesai | `/fasilitator`: pantauan semua tim (tahap, record, query terbuka, Ungkap), kontrol fase dengan konsekuensi, setup (data event, bobot skor, impor CSV peserta dengan pembagian tim otomatis, survei per tim), injeksi (siapkan aturan, cek keseimbangan, picu manual), kartu inject (kirim serentak, nilai), mode latihan (reset), ekspor CSV seluruh data. Layar proyektor (`/proyektor`, pantauan atau penghargaan), kartu kode tim untuk dicetak (`/fasilitator/kartu`), ekspor skor CSV dan cetak/PDF di `/skor`. |
| 9. Hardening dan uji beban | Sebagian | Selesai: PWA (manifest, service worker untuk tampilan, banner koneksi, isian wawancara dikirim ulang otomatis), cadangan kertas (`/fasilitator/cetak`), hapus otomatis 30 hari (Cron), tes E2E Playwright (`npm run test:e2e`) dan uji beban (`npm run test:load`) lulus di lokal, pemeriksa konten seed. Menunggu: gladi bersih H-3 (`docs/GLADI.md`), uji beban di produksi (perlu izin), uji perangkat nyata, konten final dari BI. |

## Keputusan yang sudah diambil
- Peserta sekitar 70 orang, 14 tim berisi 5 orang, 3 klaster (Pasar dan Harga, Pelaku Usaha dan Konsumen, Properti).
- Aplikasi berbasis web, nyaman di HP. Enumerator mencatat langsung di aplikasi.
- Pelatihan 3 sesi: Sesi 1 tantangan umum (pleno), Sesi 2 per klaster dan simulasi wawancara, Sesi 3 QC dan audit data (pleno).
- Evaluasi hanya Level 1 dan 2. Tidak ada fitur pemantauan pasca pelatihan.
- Front end: React + Vite + TypeScript + Tailwind (ditulis ulang, bukan melanjutkan mockup).
- 18 Okt: backend dan hosting **seluruhnya di Cloudflare** (menggantikan Supabase dan Vercel di SPEC 2), karena kuota proyek gratis Supabase penuh. Satu Worker melayani API `/api/*` dan static assets React; database D1 (SQLite).
- 18 Okt: **harus paket gratis**. Konsekuensi: maksimal 100 ribu panggilan API/hari dan 10 ms CPU per panggilan; static assets gratis tanpa batas. Pembaruan data antaranggota memakai polling hemat, bukan realtime.
- Pengganti RLS: pemeriksaan sesi, tim, dan peran di setiap rute (`worker/lib/access.ts`), diuji di `worker/test/access.test.ts`.
- Sesi peserta: token HMAC di perangkat; bergabung ulang dengan nama yang sama membatalkan sesi lama. PIN fasilitator di-hash PBKDF2 (2.000 iterasi agar muat batas CPU) dan dibatasi 5 percobaan per 10 menit.
- Injeksi terlihat oleh tim hanya bila fase `audit`/`closed` **dan** fasilitator sudah menekan Ungkap untuk tim itu (`teams.revealed_at`). Sebelum itu versi injeksi tampil sebagai `handoff` oleh peserta yang menyerahkan.
- Fase acara berlaku untuk seluruh event (`events.phase`), sesuai SPEC.
- Konten seed diekspor dari mockup (`scripts/export-mockup-seed.mjs`); setelah itu `seed/` adalah sumber kebenaran.
- Mockup HTML dipindah ke `mockup/` sebagai acuan tampilan dan proposal.

## Keputusan Fase 4
- Ambang anomali harga memakai `events.settings.price_anomaly_threshold` (20%) sesuai SPEC 5.3, ditambah aturan volatilitas (di luar 3x fluktuasi biasa) dan ambang TOR per pertanyaan (`validation.up/down`, mis. SHPR). Ambang per survei dari mockup hanya dipakai untuk angka non-harga.
- ~~Tiga konfirmasi (diskon, bonus, ukuran) wajib untuk anomali harga terhadap periode lalu~~. Diubah 27 Okt atas permintaan pemilik produk: tiga konfirmasi hanya untuk harga properti (SHPR primer dan sekunder: harga rumah tiga tipe; PPKom: tarif sewa dan service charge), ditandai `validation.confirm` per pertanyaan di `seed/instruments/properti.json`. Harga komoditas (PIHPS, SPH) cukup alasan. Menyimpang dari SPEC 5.3 yang menulisnya untuk semua harga. Catatan: TOR SPH menyebut harga pasar modern = harga label tanpa promo, jadi konfirmasi diskon bisa diaktifkan untuk SPH dengan menambah `"confirm": true` di pertanyaan SPH bila diinginkan.
- Foto bukti dikompres di perangkat (maks. 1280 px, < 400 KB) dan disimpan di D1 (`interview_photos`), karena R2 butuh kartu pembayaran. Maks. 3 foto per pertanyaan.
- Draf disimpan di `interviews.draft` (tertunda 2 detik) dan cadangan di localStorage bila offline. Record dan versi baru dibuat saat dikirim.
- Pembanding median responden lain memakai wawancara tim yang sudah dikirim.
- Belum dibuat (bukan daftar Fase 4 di SPEC 11): "Hubungi responden" untuk persona online beserta jawaban klarifikasi, klarifikasi makna "tetap" di SPE, alasan multi-pilih SK, skip logic.

## Keputusan Fase 5
- Serah terima per wawancara, bukan per tim. Centang "sudah saya periksa" wajib di setiap serah terima (ditolak server tanpa centang) dan tercatat di `handoffs`.
- Data entry bisa mulai bekerja saat fasilitator membuka fase `qc`; enumerator boleh menyerahkan sejak fase wawancara.
- QC baru bisa meneruskan bila semua jawaban disetujui atau ditandai dan tidak ada query terbuka. Jawaban yang dikoreksi kembali berstatus "belum diperiksa".
- Persetujuan data akhir supervisor ada di halaman Keputusan Lapangan (tab supervisor).
- Belum dibuat: QC dua tingkat SKDU (cek rekaman vs call back), panel khusus survei online/sumber sekunder di QC. Kartu inject saat ini dikirim fasilitator dari halaman Keputusan tim yang dilihat; panel fasilitator lengkap di Fase 8.

## Keputusan Fase 6
- Aturan per tim dibuat dari templat (`injection_rules.team_id IS NULL`) yang klaster dan instrumennya cocok, dengan id `<templat>_<kode tim>`. Tim dengan instrumen sama mendapat jenis kesalahan yang sama (adil), tetapi pertanyaan target berbeda karena dipilih dengan seed kode tim.
- Target `nth_in_team` dengan n = 1 atau 2: aturan terpicu pada serah terima ke-n tim untuk pemicu itu, sehingga setiap tim yang menyerahkan minimal 2 wawancara menerima semua kesalahan.
- Satu pertanyaan hanya dipakai satu aturan per tim. Bila tidak ada pertanyaan yang cocok untuk suatu mutasi, aturan diganti `drop_value` agar jumlah kesalahan antartim tetap sama.
- Versi injeksi tidak ditambahkan setelah versi serah terima, tetapi menggantikannya (`actor_role = system`, `handoff_actor_id` = penyerah). Peserta melihatnya sebagai serah terima oleh penyerah sampai Ungkap.
- `duplicate_record` (SPEC 6) belum didukung karena butuh record baru; templat seed tidak memakainya.
- Kunci jawaban disimpan di `injection_rules` (`fired_record_id`, `fired_at`, `target.interview_id/record_ids`) untuk skor Fase 7.

## Keputusan Fase 7
- Akurasi: setiap pertanyaan berkunci (bukan teks) di wawancara yang dikirim dihitung; record yang hilang dihitung salah. Nilai dibandingkan setelah dikonversi ke satuan baku, toleransi ±2%, periode harus kosong atau periode berjalan.
- QC catch: injeksi dianggap tertangkap bila record-nya ditandai, di-query, atau dikoreksi QC, atau diubah data entry, setelah injeksi dan sebelum QC meneruskan wawancara itu. Injeksi QC -> supervisor tidak dihitung (tidak bisa ditangkap QC), tetapi tetap dihitung untuk audit.
- Kualitas audit = F1 (gabungan presisi dan recall) temuan tim, dihitung setelah Ungkap. Temuan cocok bila menunjuk record yang disuntik.
- Netralitas dan probing = rata-rata indikator witness (1–4) dari form observasi, dibagi 4. Keputusan dan komitmen = rata-rata nilai fasilitator dibagi 4. Total = rata-rata berbobot (`events.settings.scoring_weights`) dari komponen yang sudah ada datanya.
- Skor individu menurut peran: enumerator = akurasi dan observasi wawancaranya; data entry dan QC = QC catch tim; supervisor = keputusan inject; semua = kualitas audit tim dan komitmen perannya. Per mitra = rata-rata skor individu.
- Temuan dikirim oleh supervisor (minimal 1) lalu terkunci. Ungkap tetap bisa ditekan walau tim belum mengirim; temuan langsung dikunci.
- Komitmen satu per peran per tim (dua enumerator berbagi satu isian, penulis terakhir tercatat), 1–3 kalimat, hanya selama fase `audit`.
- Penghargaan: tim dengan nilai tertinggi per komponen (akurasi, QC catch, probing, keputusan); nilai sama menghasilkan pemenang bersama.
- Ekspor skor dan pengumuman penghargaan dibuat di Fase 8.

## Keputusan Fase 8
- Satu event per database. "Buat event" diwujudkan sebagai ubah nama, tanggal, dan bobot skor event yang ada, ditambah impor peserta dan mode latihan. Konten (instrumen, persona, kartu, templat injeksi) tetap dari `seed/`.
- Impor CSV (kolom nama, mitra, peran, tim; pemisah koma, titik koma, atau tab) hanya pada fase `setup`, karena menghapus seluruh pekerjaan tim dan mengganti semua anggota. Tim bernama "Tim n" mempertahankan kode, klaster, dan survei; tim baru mendapat klaster bergiliran dan survei pertama klaster itu; tim di luar jumlah baru dihapus. Kode tim baru: prefiks klaster + digit terakhir nomor tim + 2 huruf acak.
- Pembagian otomatis: jumlah tim = jumlah supervisor tanpa nomor tim + tim bernomor. Slot 1/2/1/1 diisi dengan meminimalkan rekan semitra dalam satu tim, lalu ditukar antartim selama jumlah pasangan semitra berkurang. Kelebihan peran memblokir impor; kekurangan hanya peringatan. Pratinjau di layar memakai fungsi yang sama dengan server (`shared/roster.ts`).
- Survei tim bisa diganti selama tim belum memulai wawancara; aturan injeksi terjadwal dan rencana tim ikut dihapus.
- Picu manual menerapkan aturan pada wawancara terakhir tim yang sudah melewati titik serah terima aturan itu, dengan versi baru yang tersamar sebagai serah terima oleh orang yang menyerahkan.
- Keseimbangan injeksi: "Seimbang" bila semua tim punya jumlah aturan yang sama dan tim dengan survei sama punya kombinasi (titik serah terima, jenis) yang sama.
- Mode latihan menghapus pekerjaan tim (wawancara, data, query, kartu terkirim, temuan, komitmen, aturan tim, status Ungkap) dan mengembalikan fase ke `setup`; perlu mengetik kode event.
- PDF skor memakai cetak browser (print CSS), bukan PDF dari server, agar tetap di paket gratis.
- Ekspor seluruh data event (SPEC 9): satu baris per versi record, nilai mentah dalam JSON, termasuk kolom `disuntikkan` (hanya fasilitator).
- Fasilitator langsung masuk ke Panel setelah login; layar Panel, Skor, kartu tim, dan proyektor tidak perlu memilih tim.

## Keputusan Fase 9
- Uji beban dan E2E menemukan tiga masalah nyata, sudah diperbaiki dan dikunci dengan tes:
  1. Batas percobaan masuk dihitung per IP untuk semua percobaan. Di hotel, 70 HP keluar lewat satu IP publik, sehingga sekitar 140 percobaan (cari tim + masuk) melewati batas 60 dan peserta terkunci; staf ke-6 juga terkunci walau PIN benar. Sekarang hanya percobaan **salah** yang dihitung (30 kode/nama salah, 5 PIN salah per 10 menit per IP).
  2. Dua serah terima bersamaan dalam satu tim bisa sama-sama menerapkan satu aturan injeksi, sehingga tim menerima kesalahan ekstra yang tidak tercatat di kunci jawaban. Sekarang aturan diklaim secara atomik sebelum dipakai; yang kalah menyerahkan nilai apa adanya. Bila penyimpanan serah terima gagal, klaim dilepas.
  3. Mode latihan gagal (foreign key) setelah aturan terpicu, karena aturan menunjuk record. Urutan penghapusan diperbaiki.
- Antrean tulis offline memakai cadangan localStorage per wawancara (sudah ada sejak Fase 4) ditambah kirim ulang otomatis saat `online` dan tiap 15 detik, bukan IndexedDB: isian wawancara kecil dan hanya wawancara yang perlu bertahan offline. Layar lain menampilkan pesan bila koneksi putus.
- Service worker hanya menyimpan tampilan (HTML, JS, CSS, ikon, font) dan tidak pernah menyimpan `/api`. Hanya aktif di build produksi.
- Cadangan kertas berisi kunci jawaban persona untuk pemeran responden; hanya fasilitator yang bisa membuka.
- Hapus otomatis (SPEC 9): Cron harian 01.00 WIB menghapus pekerjaan tim dan semua nama peserta/staf 30 hari setelah `event_date`, lalu menandai `settings.purged_at`. Kode tim dan konten tetap.
- Tes E2E memakai Chrome yang terpasang (Playwright `channel: chrome`), tanpa mengunduh browser. Jawaban wawancara diisi lewat API simpan-draf; langkah lain lewat layar HP.
- Hasil uji beban lokal (14 tim, 70 peserta, 8 staf, 56 wawancara, polling tiap 5 detik): 2.347 permintaan dalam 39 detik, 0 gagal, p95 tulis terlama 902 ms. Server lokal memproses satu per satu, jadi angka produksi diharapkan lebih baik; batas CPU 10 ms hanya bisa diuji di produksi.

## Keputusan konten BI (3 Nov)
- Konten survei dibangun ulang dari kuesioner BI (`bahan-bi/`, di luar repo) oleh `scripts/build-content.mjs`. Skrip ini sumber kebenaran untuk `seed/instruments` dan kunci jawaban di `seed/personas`; riwayat dan kunci lama dipertahankan untuk pertanyaan yang sama, yang baru dibangkitkan deterministik.
- Teks asli BI dipakai. PIHPS (3 jenis) memuat semua baris komoditas formulir (21, 22, 20 pertanyaan); SPH 20 komoditas pilihan dari 58 karena formulir lengkap terlalu panjang; SPE memuat semua bagian bertanda bintang (1a–2c, 4a–7) plus omzet (31 pertanyaan); SK 11, SKDU 12 (sektor Perdagangan Besar dan Eceran), SHPR Primer 11, SHPR Sekunder 11 (segmen menengah), PPKom 11 (Perkantoran sewa).
- Skip logic (SPEC 4 `questions.skip_logic`, sebelumnya belum dibuat): `showIf: { any: [{ q, in: [pilihan] }] }`. Pertanyaan tersembunyi tidak wajib, tidak diperiksa, tidak dinomori, dan tidak dicatat saat dikirim. Dipakai untuk SPE (makna "tetap", besaran %, alasan naik/turun) dan SKDU VI.2c.
- Kotak "…%" pada jawaban Naik/Turun SPE dijadikan pertanyaan besaran persen yang muncul bila jawaban naik/turun (atau "tetap" yang berarti meningkat/menurun sama dengan saat ini). Alasan (boleh lebih dari satu di kuesioner) dicatat sebagai satu alasan utama.
- Aturan injeksi tidak memilih pertanyaan bersyarat (bisa tidak pernah ditanyakan), dan aturan dengan syarat paling ketat (tukar nilai) memilih pertanyaan lebih dulu agar jenis kesalahan antartim tetap sama.
- Pembaruan konten di database yang berjalan: `scripts/build-content-sql.mjs` (mengganti pertanyaan dan persona, menghapus pekerjaan tim; event, tim, peserta, PIN, dan fase tetap).

## Keputusan mode kertas (4 Nov)
Permintaan pemilik produk agar data entry tetap punya pekerjaan input dari dokumen fisik, dan agar hasil kertas dibandingkan dengan aplikasi. Di luar SPEC; diputuskan pemilik produk:
- Supervisor menetapkan mode per responden di Rencana Lapangan (pilihan Aplikasi/Kertas, disimpan di `field_plans.data.modes`). Mode disalin ke `interviews.mode` saat enumerator memulai wawancara.
- Enumerator kertas mewawancarai dengan Lembar catatan dari Panel > Mode latihan > Cetak cadangan kertas (nomor pertanyaan sama dengan aplikasi), lalu menekan "Lembar sudah diserahkan ke data entry" (centang periksa, penanda kualitas, dan rekaman untuk wawancara jarak jauh tetap milik enumerator).
- Data entry mengetik semua pertanyaan di satu halaman (Input Data > Lembar kertas untuk diketik), bisa sejak fase Wawancara. Isian yang kosong/tidak terbaca ditandai (`blank: true`) dan tetap dicatat sebagai record kosong untuk di-query QC. Anomali tetap ditampilkan tetapi tidak menghalangi; yang tidak punya alasan tercatat sebagai "anomali tanpa alasan".
- Kesalahan sisipan tetap diterapkan: serah terima enumerator -> data entry (dan injeksinya) terjadi saat data entry selesai mengetik. Versi pertama milik data entry ("Diketik dari lembar kertas"); injeksi disamarkan sebagai serah terima data entry; baris `handoffs` tetap atas nama enumerator. Setelah itu alurnya sama: data entry meninjau dan meneruskan ke QC, QC mengirim query ke enumerator kertas.
- Perbandingan Kertas vs Aplikasi (`compareModes` di `worker/lib/scoring.ts`): wawancara, akurasi saat pertama dicatat dan setelah QC, isian kosong, anomali tanpa alasan, query dan koreksi per wawancara, median waktu dari mulai wawancara sampai data di QC. Tampil di Dasbor Skor (semua tim + per tim) dan di hasil pengungkapan Audit tim. Ekspor data mendapat kolom `mode`.
- Akurasi individu enumerator kertas ikut menanggung salah ketik data entry (sama seperti di lapangan); dicatat, tidak diubah.

## Keputusan peserta dan kartu aktor (4 Nov)
Dari data peserta (49 orang, 7 mitra, tab "data untuk claude") dan "Kartu Persona Aktor Responden" (PDF 16 Okt):
- 10 tim. Survei per tim (opsi B, lebih aman dari tim multi-survei): 1 PIHPS Pasar Tradisional (P1 Bu Sari, P2 Pak Joko), 2 SPH (H1 Bu Ratna, H2 Pak Andi), 3 SPE (E1–E3), 4–5 SK (K1–K3), 6–7 SKDU (D1, D2), 8 SHPR Primer (R1, R2), 9–10 PPKom (M1–M3). P3 (PIHPS Pedagang Besar/Pasokan) dan R3 (SHPR Sekunder) tidak dipakai di aplikasi.
- Persona di `seed/` disamakan dengan kartu oleh `scripts/apply-actor-cards.mjs` (jalankan setelah `build-content.mjs`): nama, profil, saluran, kunci jawaban, riwayat. Persona tanpa aktor menjadi cadangan. Riwayat yang tidak ada di kartu dibuat sama dengan jawaban (tidak memicu anomali); omzet SPE bulan lalu, SKDU periode lalu, dan PPKom ditetapkan di skrip, perlu ditambahkan ke kartu.
- H2 Pak Andi menjadi responden kedua SPH (kartu inject "pindah lapak" tidak ada di aplikasi). Luasan typical floor PPKom diubah per lantai (M1 1.600, M2 1.200, M3 1.500 m²; kartu menyebut 32.000/18.500/24.000).
- Telur: 15 butir per kg (kartu: Rp2.000/butir = Rp30.000/kg); sebelumnya 16. Batas wajar omzet SPE (sampai Rp50 miliar), luasan PPKom, dan unit SHPR Primer dilebarkan agar jawaban kartu tidak terbaca anomali.
- Satu orang dua akun: baris CSV dengan nama dan mitra sama boleh berbeda peran atau tim (data entry + QC di Tim 2 dan Tim 3; satu supervisor untuk Tim 9 dan 10). Header aplikasi menampilkan tombol ganti peran/tim (`POST /api/switch`); QC memeriksa ketikannya sendiri (diterima pemilik produk). Tim bernomor boleh 3 enumerator (Tim 5, Tim 8).
- Aturan injeksi memilih pertanyaan yang dijawab aktor tim (bukan "tidak tersedia"); bila tidak ada pertanyaan yang dijawab semua aktor (PIHPS), aturan terpicu pada wawancara pertama yang memuatnya. Sebelumnya aturan bisa menargetkan komoditas yang tidak dijual siapa pun dan tidak pernah terpicu.
- Perbaikan mode kertas: record ketikan dibuat sebelum aturan injeksi diklaim (sebelumnya pengiriman lembar gagal 500 bila ada aturan yang terpicu).
- Penyiapan event: `node scripts/setup-peserta.mjs --csv .wrangler/peserta-12-tim.csv --pin <PIN> [--url <produksi> --yes]` (fase setup, impor, survei tiap tim, aturan injeksi). CSV berisi nama asli, disimpan di `.wrangler/` (tidak masuk git).

## Keputusan pembagian 12 tim (4 Nov, menggantikan pembagian 10 tim di atas)
Permintaan pemilik produk: satu mitra boleh memegang beberapa survei, dan setiap enumerator punya responden.
- 12 tim, 49 orang, 65 akun (`.wrangler/peserta-12-tim.csv`). Survei tim 1–10 tetap seperti sebelumnya (kode tim tidak berubah); tim 11 PIHPS Pedagang Besar dan tim 12 PIHPS Data Pasokan ditambahkan.
- PT Solusi Lingkar Data memegang tim 1 (PIHPS Pasar Tradisional), 2 (SPH), dan 3 (SPE): supervisor yang sama di ketiganya, satu orang menjadi data entry dan QC di ketiganya (6 akun), enumerator per survei. RAD Research tim 4–5 (SK): supervisor tim 4 juga QC tim 4 dan 5, data entry yang sama untuk tim 4 dan 5. CV Panca Putra Mandiri memegang tim 11 dan 12 dengan lima orang dan peran yang sama di keduanya.
- Pindah antartim memakai tombol ganti peran/tim yang sudah ada; pilihan di menu sekarang menyebut survei timnya ("Ganti ke QC · Tim 2 (Survei Pemantauan Harga)").
- Tim bernomor boleh 4 enumerator (`MAX_ENUMERATORS`), karena SPE dan kedua tim SK punya 4 enumerator.
- Responden ditambah agar jumlahnya sama dengan jumlah enumerator tim: P3 Haji Darmo dipakai untuk PIHPS Pedagang Besar dan Data Pasokan sesuai kartu; responden baru yang belum ada di PDF kartu: Koh Liong (PB dan Pasokan r2), Bu Rosa (SPE r4), Mas Fikri (SK r4), Pak Hadi (SHPR Primer r3, karena tim 8 punya 3 enumerator). Jebakan mereka ada di `clarifications` dan tercetak di cadangan kertas; perlu dibuatkan kartu aktor. Total 23 responden untuk 21 aktor (19 kartu + 2 cadangan), jadi beberapa aktor memerankan lebih dari satu (keputusan pemilik produk).
- Riwayat yang ditetapkan di skrip, belum ada di kartu P3: pasokan bawang merah minggu lalu 50 kuintal (naik ke 60) dan cabai rawit merah 38 kuintal (turun ke 30), agar sesuai penyebab perubahan di kartu.
- Isian Data Pasokan boleh dikosongkan ("Tidak ada pasokan"), karena kartu P3 meminta komoditas lain dikosongkan.

## Keputusan tahap per tim (5 Nov)
Permintaan pemilik produk: setiap tim maju sendiri tanpa menunggu fase serentak. Menyimpang dari SPEC (fase per event).
- Fase acara tinggal tiga di Panel: Persiapan acara (`setup`), Berjalan (`interview`; nilai lama preparation/qc/audit juga dibaca Berjalan, karena CHECK di skema), Selesai (`closed`).
- Aturan buka tahap per tim (`worker/lib/stages.ts`): Rencana terbuka saat acara berjalan; Wawancara, Input, QC, dan Keputusan terbuka setelah supervisor mengonfirmasi rencana (atau bila tim sudah punya wawancara, untuk data lama); Audit terbuka saat semua responden di rencana punya wawancara yang disetujui sebagai data akhir (kolom baru `teams.audit_opened_at`, migrasi 0007), atau saat fasilitator menekan "Buka audit" untuk tim itu di Pantauan.
- Ungkap tetap per tim dan hanya bisa setelah audit tim terbuka. Injeksi terlihat bila audit tim terbuka dan sudah diungkap.
- Mode latihan dan pembaruan konten ikut menghapus `audit_opened_at`.
- Tes lama yang memindahkan fase memakai `worker/test/phase.ts`: fase interview ke atas dianggap rencana semua tim dikonfirmasi; fase audit membuka audit semua tim.
- Uji beban: supervisor mengonfirmasi rencana, enumerator mewawancarai semua responden yang ditugaskan. Temuan: pemeriksa konsistensi uji beban melaporkan 3-4 tim hanya mendapat 3 dari 4 kesalahan sisipan (tim dengan 2-3 responden aktor). Ini sudah terjadi sebelum perubahan tahap per tim. Diperbaiki 5 Nov (lihat di bawah).
- Penyebab kesalahan sisipan yang hilang: aturan "terpicu pada serah terima ke-n" menghitung serah terima yang sudah tercatat. Dua serah terima yang berjalan bersamaan (dua enumerator menyerahkan 24 ms berselang) sama-sama terbaca "ke-1", sehingga aturan n = 2 tidak terpicu di tim dengan 2-3 wawancara. Sekarang urutan = maksimum(hitungan serah terima + 1, urutan wawancara dimulai di tim), yang tidak bisa seri. Dikunci tes `worker/test/injection.test.ts` (gagal tanpa perbaikan). Uji beban kini mengisi angka berbeda untuk pertanyaan tanpa riwayat (sebelumnya semua 1, sehingga tukar nilai dilewati) dan lulus: 14 tim, kesalahan seimbang.

## Keputusan lembar observer (5 Nov)
- Form Observasi memakai 15 indikator dari lembar observer pemilik produk, dalam dua bagian: Sikap dan Probing (7) dan Ketepatan Angka (8). Disimpan di `events.settings.witness_indicators` dengan kolom `group`.
- Setiap indikator dijawab Ya / Tidak / Tidak berlaku dengan catatan per indikator. Penghitung pertanyaan mengarahkan/probe netral dan catatan umum tetap. Disimpan di `observations.indicator_scores` sebagai `{id: {v, note}}` (tanpa migrasi).
- Skor Netralitas dan probing = persentase Ya dari indikator yang berlaku (Tidak berlaku dan kosong tidak dihitung). Baris lama berisi angka 1-4 dibaca sebagai angka/4.
- Butir "Pergantian pedagang" tetap dimasukkan sesuai lembar, walau di aplikasi H2 Pak Andi bukan pedagang pengganti (hampir selalu Tidak berlaku).
- Fasilitator dan observer mengisi form masing-masing (satu isian per staf per wawancara); setiap login staf adalah akun terpisah.

## Keputusan judul checklist (4 Nov)
- Judul "Checklist pencegahan per peran" (SPEC 5.2) diganti "Checklist pemahaman peran" di layar Rencana dan cadangan kertas atas permintaan pemilik produk, karena "pencegahan" ambigu dalam bahasa sehari-hari. Isi dan cara kerja tidak berubah.

## Penyimpangan dari SPEC bagian 4 (tercatat di migrasi sebagai "tambahan")
- Fase 7: `teams.findings_submitted_at`; `commitments.rating/author_id/updated_at` dan indeks unik (tim, peran).
- `teams.instrument_id` dan `teams.revealed_at`; `instruments.meta`; `questions.key/label/options/validation`; `personas.instrument_id/key`; `interviews.holder`; `record_versions.handoff_actor_id`; `injection_rules.team_id` (NULL = templat); `observations.neutral_probes`; `interviews.draft`; tabel `interview_photos` (pengganti `photos`); indeks unik observasi per observer; tabel `handoffs` dan `qc_slips` (routing slip).
- Tabel baru: `field_plans` (rencana lapangan), `activity` (log Beranda), `login_attempts` (pembatas percobaan).
- `questions.prior_value` menyimpan riwayat per persona, bukan satu nilai.
- `record_versions_public` diwujudkan sebagai fungsi `toPublicVersion` di server, bukan view SQL.

## Keputusan terbuka
1. Daftar peserta final (nama, mitra, peran) dan format CSV dari BI.
2. Ambang selisih untuk survei yang TOR-nya tidak menyebut angka (PIHPS, SPH, SPE, PPKom).
3. Lampiran pedoman QC SKDU (Lampiran 3, 4, 6) dan catatan temuan QC nyata dari BI.
4. ~~Versi final kuesioner~~ Diputuskan 28 Okt: pakai kata-kata asli kuesioner BI untuk pertanyaan bertanda bintang di PDF dari pemilik produk; menunggu berkas zip.
5. Penyusun persona dan jawaban klarifikasi: tim konten Belajarlagi atau Claude Code.
6. Pemilik akun hosting dan nasib aplikasi setelah acara. Akun Cloudflare saat ini milik aibelajarlagi@gmail.com.
7. ~~Jumlah pertanyaan~~ Diputuskan 28 Okt: boleh sampai 11 per survei (menyimpang dari SPEC 8 yang menyebut 5–8).
8. Persona: SPEC meminta 6–8 per klaster; seed berisi 4–6 per survei (51 total, termasuk cadangan).
9. Ungkap per tim (sekarang) atau serentak untuk semua tim?
10. Interval polling dan perlu tidaknya naik ke Workers Paid (US$5) bila uji beban menunjukkan batas 100 ribu/hari terlewati.
11. Rencana yang sudah dikonfirmasi tidak bisa dibuka lagi oleh supervisor. Perlu tombol "buka kembali" untuk fasilitator?
12. Tabel "bekal lapangan" (data periode lalu) dari mockup tidak dimasukkan ke Rencana karena tidak ada di SPEC 5.2. Perlu?
13. Bobot skor final (sekarang sama rata) dan pemetaan skor individu per peran perlu disetujui BI.
14. Rumus akurasi menghitung jawaban yang hilang sebagai salah. Untuk komoditas yang memang kosong (SPH, PIHPS) kunci jawaban persona perlu ditandai `na`.
15. Ungkap per tim tetap dari pantauan; perlu tombol "Ungkap semua"? (terkait nomor 9).
16. Nama dan PIN fasilitator: PIN event belum bisa diganti dari panel (ganti lewat seed atau database).
17. ~~Kunci jawaban grup persen tidak berjumlah 100~~ Diputuskan 3 Nov: dibetulkan menjadi 100 (kunci dan riwayat periode lalu). Semula: kunci jawaban grup persen tidak berjumlah 100 pada sk/r1 (105), sk/r4 (102), shpr-primer/r2 (99), shpr-primer/r4 (101). Enumerator yang mencatat persis tidak bisa mengirim, jadi akurasi maksimal tim itu kurang dari 100%. Sengaja (responden yang perlu di-probing) atau dibetulkan menjadi 100? Lihat `npm run seed:check`.
18. Uji beban di produksi: menjalankan Mode latihan di produksi dan memakai sekitar 2.400 dari 100 ribu permintaan harian. Jalankan sebelum gladi?

## Deploy
- Produksi: https://survey-floor.belajarlagi.workers.dev (Worker `survey-floor`, D1 `survey-floor` region APAC).
- PIN fasilitator produksi acak, tersimpan lokal di `.wrangler/production-pin.txt` (tidak masuk git). SESSION_SECRET dipasang lewat `wrangler secret put`.
- Fase acara di database produksi saat ini `setup` (sejak pembagian 12 tim, 5 Nov); ubah dari Panel Fasilitator > Fase. Selalu cek isi database produksi sebelum mengganti konten atau peserta: catatan di sini bisa tertinggal dari pemakaian uji coba.
- Mengganti `database_id` di wrangler.jsonc juga mengganti database lokal; jalankan `npm run db:reset` setelahnya.

## Log sesi
- 14–16 Okt: mockup HTML (vanilla JS, localStorage) untuk proposal, 10 survei, screenshot di `mockup/mockup-screens/`.
- 18 Okt, Fase 0–1: stack Cloudflare (Workers + D1) + React. Skema, aturan akses, seed, 28 tes lulus (25 API, 3 UI). Typecheck, lint, format, build lulus. Belum di-deploy (akun Cloudflare belum ada).
- 18 Okt, Fase 2: layar masuk, masuk staf, kerangka per peran, Beranda Tim. 45 tes lulus (36 API, 9 UI). Akun Cloudflare dihubungkan, D1 produksi dibuat dan di-seed, deploy pertama berhasil dan diuji (masuk, Beranda, keluar).
- 19 Okt, Fase 3: Rencana Lapangan dan checklist. 66 tes lulus (49 API, 17 UI). Diuji di browser (supervisor simpan, enumerator melihat), migrasi 0002 dan checklist dasar diterapkan ke produksi, deploy.
- 19 Okt, Fase 4: wawancara dan observasi. 106 tes lulus (63 API, 18 mesin validasi, 25 UI). Diuji di browser lokal: anomali cabai, simpan otomatis, kirim -> 11 versi entry. Migrasi 0003 + indikator witness diterapkan ke produksi, deploy.
- 19 Okt, Fase 5: rantai serah terima dan kartu inject. 123 tes lulus (70 API, 18 mesin validasi, 35 UI). Diuji di browser lokal: data entry -> QC (setujui 10) -> supervisor setujui; versi entry -> handoff x3. Migrasi 0004 diterapkan ke produksi, deploy.
- 19 Okt, Fase 6: mesin injeksi. 134 tes lulus (81 API, 18 mesin validasi, 35 UI), termasuk: peserta tidak melihat penanda injeksi sebelum Ungkap, tim lain tidak bisa membaca aturan, jumlah kesalahan sama antartim. Deploy tanpa migrasi baru; /api/injection-rules tanpa sesi ditolak (401).
- 19 Okt, Fase 7: audit, komitmen, penilaian. 153 tes lulus (94 API, 18 mesin validasi, 41 UI), termasuk rumus skor pada data uji. Diuji di browser lokal: satu tim sampai audit, temuan dikirim, Ungkap -> 4 injeksi, 3/3 tertangkap QC, presisi 100%, recall 25%; dasbor skor fasilitator. Migrasi 0005 diterapkan ke produksi, deploy.
- 20 Okt, Fase 8: panel fasilitator. 177 tes lulus (105 API, 25 shared, 47 UI). Diuji di browser lokal: login fasilitator -> Panel, impor CSV 70 orang -> 14 tim (5 mitra berbeda per tim), siapkan injeksi -> Seimbang, pindah fase, proyektor, kartu kode tim. Tanpa migrasi baru, deploy.
- 20 Okt, Fase 9: PWA, banner koneksi, cadangan kertas, hapus otomatis, tes E2E dan uji beban. 184 tes lulus (111 API, 25 shared, 48 UI) + E2E lulus + uji beban lokal lulus. Tiga bug ditemukan dan diperbaiki (batas masuk per IP, injeksi ganda saat serah terima bersamaan, reset setelah injeksi). Deploy dengan Cron harian; tanpa migrasi baru.
- 27 Okt: tiga konfirmasi kepekaan angka dipindah dari harga komoditas ke harga properti (8 pertanyaan SHPR/PPKom). 185 tes lulus. Database lokal dan produksi diperbarui (UPDATE questions.validation, 8 baris), deploy.
- 3 Nov: konten BI (teks asli, PIHPS lengkap, SPE lengkap dengan skip logic) dan fitur skip logic. 187 tes lulus, uji beban lokal (2.829 permintaan, 0 gagal) dan E2E lulus. Belum dipasang di produksi: menunggu izin deploy dan pembaruan konten (menghapus pekerjaan tim di produksi).
- 3 Nov: konten BI dan skip logic dipasang di produksi (deploy kode + scripts/build-content-sql.mjs; 3 wawancara uji coba terhapus). Subdomain workers.dev akun diganti di Cloudflare menjadi belajarlagi: alamat aplikasi sekarang https://survey-floor.belajarlagi.workers.dev (alamat lama tidak berlaku).
- 3 Nov: perbaikan kunci grup persen (4 persona, 6 riwayat) diterapkan ke produksi lewat UPDATE terbatas (.wrangler/fix-persen.sql); tidak ada data yang dihapus.
- 4 Nov: kartu aktor diterapkan ke persona, ganti peran/tim untuk satu orang dua akun, target injeksi sesuai jawaban aktor, perbaikan error kirim lembar kertas, 49 peserta disiapkan di lokal (10 tim). 197 tes dan E2E lulus.
- 4 Nov: dipasang di produksi (deploy versi 76f08b87, build-content-sql, setup-peserta): 10 tim, 52 akun untuk 49 orang, aturan injeksi seimbang, fase setup, 0 wawancara.
- 4 Nov: mode kertas untuk data entry (migrasi 0006, Rencana, serah terima lembar, layar mengetik, perbandingan Kertas vs Aplikasi). 191 tes dan E2E lulus; dicek di browser lokal. Dipasang di produksi 4 Nov (migrasi 0006 remote + deploy versi d92c3925); data produksi tidak berubah.
- 4 Nov: judul checklist menjadi "Checklist pemahaman peran" (hanya teks tampilan). 197 tes lulus. Dipasang di produksi (versi 6b662168), data tidak berubah.
- 5 Nov: pembagian 12 tim dipasang di produksi (deploy versi 9536ff68, build-content-sql, setup-peserta) atas izin pemilik produk. 7 wawancara uji coba 4 Nov terhapus (2 terkirim di Tim 10). Hasil: 12 tim, 65 akun, aturan injeksi seimbang, fase setup. Kode baru: Tim 11 PRP1MP (PIHPS Pedagang Besar), Tim 12 UKN2LM (PIHPS Data Pasokan); kode tim 1-10 tetap.
- 5 Nov: kartu aktor versi 5 Nov dibuat (Claude Docs). Catatan jebakan Koh Liong, Mas Fikri, dan Pak Hadi disamakan di produksi lewat UPDATE terbatas (.wrangler/fix-jebakan.sql, 3 baris); data lain tidak berubah.
- 5 Nov: lembar observer 15 indikator (Ya/Tidak/Tidak berlaku + catatan) dipasang di produksi: deploy versi c68fdd78 dan UPDATE events.settings.witness_indicators (.wrangler/settings-observer.sql). Fase dan 3 wawancara yang sedang ada tidak berubah.
- 5 Nov: tahap per tim dipasang di produksi (migrasi 0007 remote + deploy versi e1d6ed19). Fase tetap "interview" (dibaca Berjalan); 4 wawancara tidak berubah. Setelah pasang: Tim 4 (rencana dikonfirmasi) dan Tim 6, 8 (sudah ada wawancara) terbuka sampai Keputusan; tim lain menunggu konfirmasi rencana.
- 5 Nov: perbaikan pemicu injeksi saat serah terima bersamaan dipasang di produksi (deploy versi e0acea57, tanpa perubahan database).
- 5 Nov: keterangan di bawah setiap kolom angka (wawancara, ketik lembar kertas, edit data entry/QC, koreksi query): "ketik angka saja tanpa titik atau koma" atau "tanpa titik ribuan; desimal pakai koma" untuk pertanyaan yang memakai desimal (validation.round < 1), satuan yang berlaku, dan baris "Terbaca: ..." dengan peringatan bila pertanyaan tanpa desimal diisi desimal. Draf yang dibuka lagi menampilkan angka tanpa titik ribuan.
- 5 Nov: keterangan kolom angka dipasang di produksi (deploy versi defa65e8, tanpa perubahan database).
- 5 Nov: logo belajarlagi + "by belajarlagi" di layar masuk peserta, masuk staf, dan bagian bawah menu (public/belajarlagi.webp, ikut cache service worker v2).
- 5 Nov: logo by belajarlagi dipasang di produksi (deploy versi 198f4e33, tanpa perubahan database).
- 5 Nov (revisi): logo belajarlagi dihapus; tulisan "by belajarlagi" hanya di layar masuk, tepat di bawah "Survey Floor".
- 5 Nov: revisi by belajarlagi tanpa logo dipasang di produksi (deploy versi d0b9f0f4).
- 5 Nov malam: data produksi direset untuk gladi kedua (logika sama dengan Mode latihan). Cadangan sebelum reset: `.wrangler/backup-sebelum-gladi2-2016.sql`. Hasil: fase Persiapan, 0 wawancara/record/observasi/rencana, 12 tim dan akun tetap.
- 5 Nov malam: dokumen "Skenario QC Survey Floor" (Claude Docs) untuk instruktur: 4 kesalahan sisipan per tim + jebakan responden. Daftar per tim dihitung di D1 lokal yang disalin dari konfigurasi tim produksi (kode, klaster, survei sama; hash aturan deterministik per kode tim). D1 lokal kini memakai kode tim produksi; jalankan `npm run db:reset` untuk kembali ke seed.
- 5 Nov malam (lokal, belum dipasang): kelompok SHPR dipecah. Tim 8 SHPR Primer (Anwar enumerator, Nisrina DE, Adib SPV+QC; 2 responden R1 Pak Yoga + Pak Hadi, Ibu Santi jadi cadangan) dan Tim 13 baru SHPR Sekunder (Tentya enumerator, M. Ali Akbar DE, Heriyanto Andri SPV+QC; 2 responden: Pak Teddy dari kartu PDF, telepon, dan Ibu Lestari baru, tatap muka; diperankan fasilitator). Ellin Novita diganti Hayatun Nufus (SPV Tim 6). Daftar: `.wrangler/peserta-13-tim.csv`. apply-actor-cards kini mendukung jawaban teks. Dokumen kartu persona diperbarui (rev 19).
- 5 Nov 23.46: pembagian 13 tim dipasang di produksi atas izin pemilik produk (cadangan `.wrangler/backup-sebelum-13tim-2346.sql`; build-content-sql + setup-peserta; tanpa deploy kode). Hasil: 13 tim, 67 akun, fase setup, data gladi terhapus. Kode tim 1-12 tetap; Tim 13 SHPR Sekunder = PSR3CT. Aturan injeksi Tim 1-7 dan 9-12 sama persis dengan dokumen Skenario QC; dokumen diperbarui untuk Tim 8 dan Tim 13.
- 6 Nov (masukan klien SK, lokal, belum dipasang): (1) periode SK November 2026 dan keterangan "Survei · periode …" di atas layar wawancara/QC; (2) 8 pertanyaan SK punya pilihan "Bulan pembanding" (36 bulan, Jan 2025–Des 2027; `validation.askMonth/refMonth`). Wajib dipilih; bulan keliru hanya tampil di QC/supervisor (`checkRefMonth`), `refMonth` tidak dikirim ke enumerator; (3) petunjuk probing ditulis ulang per pertanyaan untuk semua survei (`scripts/apply-probes.mjs`; field baru same/na/tenx dipakai petunjuk tanda oranye); (4) SK tanpa "Responden tidak tahu" (`validation.noNa`, isian na diblokir); (5) query di layar enumerator diurutkan sesuai kuesioner dan menampilkan teks pertanyaan (penyebab koreksi 60/30/10 tertukar: urutan terbaru di atas). Kartu persona SK diberi pemicu bulan (rev 21).
- 6 Nov 00.33: perbaikan SK dan probing dipasang di produksi atas izin pemilik produk (deploy versi 0f473201, build-content-sql, setup-peserta 13 tim; cadangan `.wrangler/backup-sebelum-sk-0033.sql`). Periode SK di tabel instruments diperbarui manual karena build-content-sql belum menyentuh `instruments.meta`; skrip kini ikut memperbarui meta. Aturan injeksi 13 tim sama dengan dokumen Skenario QC. Fase setup, 0 wawancara.
- 6 Nov (masukan klien SPE, lokal): SPE lag. Periode "Oktober 2026 (dilaksanakan November 2026)"; omzet_jan/omzet_feb kini Oktober 2026 (realisasi) dan November 2026 (perkiraan), kunci tetap; periode referensi pakai nama bulan (September/Oktober/November 2026) dan `validation.period` per pertanyaan (omzet perkiraan = November). 5 pertanyaan ekspektasi (3/6/12 bulan) pakai bulan pembanding, dihitung dari bulan data Oktober 2026: Jan 2027, Apr 2027, Okt 2027; bulan di teks pertanyaan dihapus. Kartu persona dan Skenario QC disesuaikan (Januari→Oktober, Februari→November).
- 6 Nov 00.54: perbaikan SPE dipasang di produksi atas izin pemilik produk (deploy versi d1dc5e0b, build-content-sql dengan meta, setup-peserta 13 tim; cadangan `.wrangler/backup-sebelum-spe-0054.sql`). Periode SPE dan 5 bulan pembanding terverifikasi; aturan injeksi 13 tim tidak berubah. Fase setup, 0 wawancara.
- 6 Nov (lokal): banner "Ada versi baru aplikasi" (`src/components/UpdateBanner.tsx`). Build menulis `version.json` (vite.config.ts, plugin kecil) dan menanam versi yang sama sebagai `__APP_VERSION__`; aplikasi produksi membaca /version.json (statis, tidak memakai kuota /api) saat dibuka, setiap 2 menit saat layar aktif, dan saat layar dibuka lagi. Diuji dengan `vite preview`: versi berbeda → banner, versi sama → tidak.
- 6 Nov 01.23: banner versi baru dipasang di produksi atas izin pemilik produk (deploy versi 18a69c62; kode saja, data tidak disentuh). /version.json cocok dengan versi di bundle.
- 6 Nov (lokal): label status QC (Belum diperiksa/Disetujui/Ditandai/Final) disembunyikan di layar Data Entry; tetap tampil di QC dan Supervisor.
- 6 Nov: label Data Entry dipasang di produksi atas izin pemilik produk (kode saja).
- 6 Nov (lokal): audit semua jawaban acuan kartu terhadap aturan aplikasi. Dua kesalahan diperbaiki: (1) batas bawah rentang PIHPS Data Pasokan (dari data lama, di atas angka kartu) jadi 1 kuintal / 0,1 kiloliter (apply-actor-cards); (2) cek "berbeda dari responden lain" (peer) kini hanya untuk harga barang, bukan porsi SK, omzet SPE, atau angka gedung PPKom. Sisa tanda pada jawaban acuan disengaja (perubahan yang wajib diberi alasan: Bu Sari, SPH, Bu Rosa, Pak Yoga, Ibu Lestari, PPKom).
- 6 Nov 01.54: perbaikan rentang Data Pasokan dan cek antarresponden dipasang di produksi atas izin pemilik produk (deploy versi 737370eb, build-content-sql, setup-peserta; cadangan `.wrangler/backup-sebelum-rentang-0154.sql`). Aturan injeksi 13 tim tidak berubah; data percobaan terhapus; fase setup.
- 6 Nov (lokal): Bu Fitri (SKDU D1) tetap telepon, tanpa cerita form online/call back; kesalahan isian online jadi jebakan lisan (clarifications.jebakan di aplikasi, kartu persona D1 diperbarui + catatan instruktur sesi 2). Jawaban acuan tidak berubah.
- 6 Nov 02.03: perubahan Bu Fitri dipasang di produksi atas izin pemilik produk (build-content-sql + setup-peserta; tanpa deploy kode; cadangan `.wrangler/backup-sebelum-fitri-0203.sql`).
- 6 Nov (lokal): bug isian hilang saat enumerator pindah tab lalu kembali. Penyebab: layar wawancara memakai salinan cache sejak pertama dibuka (staleTime Infinity); simpan otomatis berikutnya bisa menimpa draf server dengan versi kosong. Perbaikan: setelah draf tersimpan, cache wawancara ikut diperbarui; status 'sudah tersimpan' dan cadangan perangkat hanya dihapus bila tidak ada ketikan baru selama penyimpanan. Tes regresi di Interview.test.tsx.
- 6 Nov: perbaikan isian hilang saat pindah tab dipasang di produksi atas izin pemilik produk (kode saja, data tidak disentuh).
- 6 Nov (lokal): Rangkuman Observasi untuk debriefing di /fasilitator/observasi (tautan di Panel). API GET /facilitator/observations/summary menggabungkan lembar semua observer per enumerator (satu orang dua akun digabung per nama+mitra). Halaman: gambaran keseluruhan (angka ringkas + batang % Ya per indikator, urut terendah, tanda 'Perlu dibahas' di bawah 75%), lalu per enumerator: perlu dibahas + catatan, sudah baik, catatan umum; filter tim dan cetak.
- 6 Nov: Rangkuman Observasi dipasang di produksi atas izin pemilik produk (kode saja).
- 6 Nov: tautan Rangkuman observasi di atas Panel dipasang di produksi atas izin pemilik produk (kode saja).
- 6 Nov (lokal): form observasi tersimpan otomatis (1,5 detik setelah berhenti, saat pindah wawancara/menu, saat app disembunyikan), satu penyimpanan pada satu waktu, cadangan perangkat per akun saat koneksi putus (sf.obs.<observer>.<interview>). Form dipisah per wawancara, jadi isian tidak bisa berpindah ke wawancara lain saat daftar berubah. Panduan fasilitator diperbarui.
- 6 Nov: simpan otomatis form observasi dipasang di produksi atas izin pemilik produk (kode saja, data tidak disentuh).
- 6 Nov 08.47: reset terakhir sebelum acara atas permintaan pemilik produk (langkah Mode latihan lalu siapkan injeksi; cadangan `.wrangler/backup-sebelum-hari-h-0850.sql`). Terhapus 4 wawancara uji coba, 44 record, 3 observasi, 3 rencana. Hasil: fase setup, 13 tim, 67 akun tetap, 52 aturan injeksi sama dengan sebelum reset. Akun tidak diimpor ulang agar peserta yang sudah masuk tidak keluar.
- 6 Nov: jebakan Koh Liong di Kartu Persona dikoreksi menjadi "angka minggu lalu". Seed Data Pasokan (`scripts/apply-actor-cards.mjs`, `seed/personas/pasar_harga.json`) masih bertuliskan "bulan lalu"; sengaja belum diubah selama acara.
- 6 Nov: label periode PIHPS Pasar Tradisional dikoreksi menjadi "Jumat, 6 November 2026" atas izin pemilik produk (UPDATE meta langsung di produksi dan di seed; data tim tidak tersentuh). Temuan yang dibiarkan: teks SKDU masih Triwulan I-2026 walau periode Triwulan IV 2026; SPE no. 29 menanyakan akhir tahun 2025.
- 6 Nov: kehadiran satu mitra berubah pada hari H. Empat akun Tim 6 dan Tim 7 diganti lewat UPDATE per id di produksi (bukan impor, agar pekerjaan tim tidak tereset) dan CSV di `.wrangler/` disamakan. Dua orang kini memegang akun di kedua tim untuk mengisi peran yang kosong. Total tetap 67 akun.
