# Survey Floor

Aplikasi simulasi survei untuk pelatihan Capacity Building Surveyor KPw BI DKI Jakarta, Jumat 6 November 2026. Sekitar 70 peserta, 14 tim, 3 klaster.

Spesifikasi lengkap ada di `SURVEY_FLOOR_SPEC.md` (disebut "SPEC" di bawah). Baca bagian yang relevan sebelum mengubah kode.
Status kerja dan keputusan ada di `NOTES.md`. Baca di awal sesi, perbarui di akhir sesi.
Folder `mockup/` adalah prototipe HTML untuk proposal: acuan tampilan, alur, dan aturan validasi. Bukan bagian dari aplikasi; jangan diimpor.

## Aturan kerja
- Kerjakan satu fase per sesi sesuai SPEC bagian 11. Jangan lanjut ke fase berikutnya sebelum diminta.
- Jalankan tes di akhir fase. Laporkan apa yang dibuat, apa yang belum, dan tes mana yang lulus.
- Commit kecil dengan pesan yang jelas.
- Jangan menambah fitur di luar spesifikasi. Keputusan yang ambigu dicatat di `NOTES.md` bagian "Keputusan terbuka", jangan ditebak.

## Aturan produk
- Mobile-first (lebar 360–430 px), berbasis web, tanpa instalasi.
- Seluruh teks antarmuka berbahasa Indonesia, disimpan di `src/i18n/id.ts`.
- Warna: teks `#1d345f`, primer `#30579d`, aksen `#fdc50f`. Font Rubik. Token warna di `src/index.css`.
- Kesalahan ditandai oranye dengan label teks, bukan merah-hijau.
- Target sentuh ≥ 44 px, font input ≥ 16 px.

## Aturan data dan keamanan
- Teks pertanyaan boleh memakai kata-kata asli kuesioner BI (keputusan 28 Okt), hanya untuk pertanyaan yang ditandai bintang oleh pemilik produk, maksimal 11 per survei. Angka, persona, kunci jawaban, dan riwayat periode lalu tetap dummy. Berkas PDF/zip dari BI disimpan di luar repo (`../bahan-bi/`), jangan di-commit.
- Kolom `is_injected` dan tabel `injection_rules` tidak boleh terbaca peserta sebelum fase `audit` dan Ungkap. Ini wajib diuji (`worker/test/access.test.ts`).
- Stack memakai Cloudflare, bukan Supabase/Vercel (keputusan 18 Okt, lihat `NOTES.md`). Pengganti RLS adalah `worker/lib/access.ts`: setiap rute yang membaca data tim wajib memakai `requireSession`, `assertTeamAccess`, dan `injectionsVisible`. Versi record selalu dikirim lewat `toPublicVersion`.
- Logika injeksi, skor, dan pengungkapan dijalankan di server (Worker), bukan di klien.
- Jangan menyimpan kunci atau kredensial di repo. Lokal pakai `.dev.vars` (sudah di `.gitignore`); di Cloudflare pakai `wrangler secret put`.
- Harus muat di paket gratis Cloudflare: Workers 100 ribu permintaan API/hari dan 10 ms CPU per permintaan. Hemat panggilan `/api` (polling hanya saat layar aktif), jangan pakai komputasi berat per permintaan.

## Perintah
- `npm run dev`: tampilan + API + D1 lokal di http://localhost:5173 (butuh `.dev.vars`, salin dari `.dev.vars.example`).
- `npm test`: semua tes (API di runtime Workers, UI di jsdom).
- `npm run test:e2e`: tes E2E satu tim lima peran di Chrome terpasang (Playwright; mereset data lokal).
- `npm run test:load`: uji beban 14 tim x 5 peran + 8 staf ke server lokal (lihat `docs/GLADI.md` untuk produksi).
- `npm run seed:check`: periksa konten `seed/` (jalankan setiap kali konten BI dimasukkan).
- `npm run typecheck`, `npm run lint`, `npm run format`.
- `npm run db:reset`: hapus D1 lokal, migrasi, lalu seed dari `seed/`.
- `npm run deploy`: build lalu `wrangler deploy` (butuh akun Cloudflare dan `database_id` di `wrangler.jsonc`).
- Mockup: `node mockup/server.mjs` → http://localhost:5190.
