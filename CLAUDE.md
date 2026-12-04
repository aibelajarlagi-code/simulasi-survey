# Survey Enumerator

Aplikasi simulasi survei untuk pelatihan **enumerator saja**: peserta berlatih mewawancarai aktor responden dan mencatat jawaban di HP. Tidak ada peran supervisor, data entry, atau QC.

Dibuat 4 Desember 2026 sebagai salinan Survey Floor (aplikasi pelatihan Capacity Building Surveyor KPw BI DKI Jakarta, 6 November 2026), lalu dipangkas ke bagian enumerator. Dokumen asal ada di `docs/asal-survey-floor/` dan hanya rujukan: SPEC, catatan keputusan, dan panduan gladi di sana berlaku untuk Survey Floor, bukan untuk aplikasi ini.

Status kerja, rencana, dan keputusan ada di `NOTES.md`. Baca di awal sesi, perbarui di akhir sesi.

## Aturan kerja
- Pemilik produk bukan orang teknis: pilih sendiri solusi teknisnya, jelaskan dengan bahasa sederhana.
- Kerjakan per tahap sesuai rencana di `NOTES.md`. Jalankan tes di akhir tahap, laporkan apa yang dibuat dan tes mana yang lulus.
- Commit kecil dengan pesan yang jelas.
- Keputusan yang ambigu ditulis di `NOTES.md` bagian "Keputusan terbuka" lalu ditanyakan, jangan ditebak.
- Deploy dan penulisan ke database produksi hanya setelah pemilik produk setuju secara eksplisit.

## Pemisahan dari Survey Floor
- Aplikasi ini **wajib** memakai Worker dan database D1 sendiri (`survey-enumerator` di `wrangler.jsonc`). Jangan pernah mengisi `database_id` milik Survey Floor dan jangan deploy dengan nama Worker `survey-floor`: produksi Survey Floor ada di akun Cloudflare yang sama.
- Kode tidak dibagi dengan folder `../survey-floor`. Perubahan di sini tidak perlu disalin ke sana, dan sebaliknya.

## Aturan produk (diwarisi dari Survey Floor)
- Mobile-first (lebar 360–430 px), berbasis web, tanpa instalasi.
- Seluruh teks antarmuka berbahasa Indonesia, disimpan di `src/i18n/id.ts`.
- Warna: teks `#1d345f`, primer `#30579d`, aksen `#fdc50f`. Font Rubik. Token warna di `src/index.css`.
- Kesalahan ditandai oranye dengan label teks, bukan merah-hijau.
- Target sentuh ≥ 44 px, font input ≥ 16 px.

## Aturan data dan keamanan
- Teks pertanyaan boleh memakai kata-kata asli kuesioner BI. Angka, persona, kunci jawaban, dan riwayat periode lalu dummy. Berkas PDF/zip dari BI disimpan di luar repo (`../bahan-bi/`), jangan di-commit.
- Daftar peserta berisi nama asli: simpan di `.wrangler/` (diabaikan git), jangan di-commit. Tes memakai nama rekaan.
- Kunci jawaban persona tidak boleh terbaca peserta sebelum fasilitator membukanya.
- Logika penilaian dijalankan di server (Worker), bukan di klien.
- Jangan menyimpan kunci atau kredensial di repo. Lokal pakai `.dev.vars` (salin dari `.dev.vars.example`); di Cloudflare pakai `wrangler secret put`.
- Harus muat di paket gratis Cloudflare: Workers 100 ribu permintaan API/hari dan 10 ms CPU per permintaan.

## Perintah
- `npm run dev`: tampilan + API + D1 lokal di http://localhost:5173 (butuh `.dev.vars`).
- `npm test`: semua tes (API di runtime Workers, UI di jsdom).
- `npm run test:e2e`: tes E2E di Chrome terpasang (Playwright; mereset data lokal).
- `npm run seed:check`: periksa konten `seed/`.
- `npm run check:cpu`: perkiraan waktu CPU permintaan terberat dengan data acara penuh (batas 10 ms paket gratis).
- `npm run db:migrate`: terapkan migrasi baru ke D1 lokal.
- `npm run typecheck`, `npm run lint`, `npm run format`.
- `npm run db:reset`: hapus D1 lokal, migrasi, lalu seed dari `seed/`.
- `npm run deploy`: build lalu `wrangler deploy` dari komputer ini.
- `npm run deploy:ci`: dipakai Cloudflare Workers Builds setelah `npm run build`: migrasi D1 online lalu deploy. Cabang `main` di GitHub = versi online.
- Konten: isi tiap survei di `scripts/content/*.mjs`. `node scripts/build-content.mjs` membangun pertanyaan dan persona, `node scripts/apply-probes.mjs` menulis petunjuk probing, `node scripts/apply-challenges.mjs` menulis tantangan persona (jalankan sesudah build-content), `node scripts/render-questions.mjs` menulis `docs/usulan-pertanyaan-bi.md`.
