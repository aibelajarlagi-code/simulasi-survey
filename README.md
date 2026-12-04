# Survey Enumerator

Aplikasi simulasi survei untuk pelatihan enumerator: peserta mewawancarai aktor responden dan mencatat jawaban di HP. Dibuat dari Survey Floor (pelatihan Capacity Building Surveyor KPw BI DKI Jakarta, 6 November 2026) dan sudah dipangkas ke bagian enumerator saja; format triad sedang dibangun. Rencana, status, dan keputusan: `NOTES.md`. Dokumen asal Survey Floor: `docs/asal-survey-floor/`.

## Isi repo

| Folder | Isi |
|---|---|
| `src/` | Tampilan React + TypeScript + Tailwind (teks di `src/i18n/id.ts`) |
| `worker/` | API Cloudflare Worker (Hono) di `/api/*`, aturan akses di `worker/lib/access.ts` |
| `migrations/` | Skema database D1 |
| `seed/` | Data dummy: instrumen, persona, tim (triad) dan peserta beserta persona yang mereka perankan |
| `shared/` | Logika yang dipakai server dan tampilan: validasi jawaban, impor CSV, giliran peran per ronde |
| `scripts/` | Pembuat SQL seed dan reset database lokal |
| `mockup/` | Prototipe HTML untuk proposal beserta screenshot (`mockup/mockup-screens/`) |

## Menjalankan di laptop

Tidak perlu akun Cloudflare untuk pengembangan lokal.

```bash
npm install
cp .dev.vars.example .dev.vars   # lalu isi SESSION_SECRET dengan string acak
npm run db:reset                 # buat database lokal, migrasi, seed
npm run dev                      # http://localhost:5173
```

Masuk lokal: peserta memilih nama di layar masuk (tanpa kode); fasilitator memakai PIN lokal `0611`. Daftar peserta asli (di `.wrangler/`, tidak masuk git) dimuat dengan `node scripts/load-roster.mjs <berkas.csv>` saat fase Persiapan.

Impor peserta (Panel > Setup) memakai CSV dengan kolom `nama, lembaga, survei, tim, persona 1, persona 2`; hanya `nama` yang wajib. Kolom yang kosong diisi otomatis (tim bertiga, sisa peserta jadi tim berempat; persona dipilih dari survei tim).

```bash
npm test            # tes API (runtime Workers + D1) dan UI
npm run test:e2e    # tes ujung-ke-ujung di Chrome (mereset data lokal)
npm run typecheck
npm run lint
```

Mockup lama: `node mockup/server.mjs` → http://localhost:5190.

## Versi online

https://survey-enumerator.belajarlagi.workers.dev (sejak 6 Desember 2026). Worker dan database D1-nya sendiri, terpisah dari Survey Floor. PIN fasilitator produksi tersimpan di `.wrangler/produksi.txt` (tidak masuk git). Untuk memperbarui aplikasi: `npm run deploy`; bila ada migrasi baru, jalankan juga `npx wrangler d1 migrations apply DB --remote`.

## Kolaborasi lewat GitHub

Kode disimpan di repositori GitHub pribadi. Rekan pengembang cukup diundang ke repositori itu; akun Cloudflare tidak dibagikan (akun yang sama juga menjalankan produksi Survey Floor).

- Setiap push dan pull request menjalankan tes otomatis (`.github/workflows/tes.yml`).
- Cloudflare Workers Builds memasang aplikasi otomatis setiap ada perubahan di cabang `main`. Pengaturan di dasbor Cloudflare (Worker `survey-enumerator` › Settings › Build): build command `npm run build`, deploy command `npm run deploy:ci` (menerapkan migrasi database baru, lalu deploy), cabang produksi `main`.
- Kerjakan fitur di cabang lain lalu buka pull request ke `main`; perubahan baru online setelah digabung ke `main`.
- Yang tidak pernah masuk GitHub: daftar peserta (nama asli), PIN dan kunci produksi (`.wrangler/`, `.dev.vars`), berkas BI (`../bahan-bi/`). Kunci rahasia tetap di Cloudflare (`wrangler secret put`).

## Deploy ke Cloudflare dari nol (paket gratis)

Satu Worker melayani tampilan dan API, database di D1. Langkah sekali jalan setelah akun Cloudflare dibuat:

1. `npx wrangler login`
2. `npx wrangler d1 create survey-enumerator`, lalu salin `database_id` yang muncul ke `wrangler.jsonc` (menggantikan placeholder `00000000-...`).
3. `npx wrangler d1 migrations apply DB --remote`
4. Seed dengan PIN fasilitator rahasia:
   `FACILITATOR_PIN=<pin> node scripts/build-seed-sql.mjs` lalu `npx wrangler d1 execute DB --remote --file=.wrangler/seed.sql`
5. `npx wrangler secret put SESSION_SECRET` (isi string acak panjang).
6. `npm run deploy` → aplikasi tersedia di `https://survey-enumerator.<subdomain>.workers.dev`.

Batas paket gratis: 100 ribu panggilan API per hari dan 10 ms CPU per panggilan. Tampilan (static assets) tidak dihitung. `npm run check:cpu` memperkirakan waktu CPU permintaan terberat dengan data acara penuh; skor disimpan saat wawancara dikirim dan ekspor data diunduh per kelompok agar tiap permintaan tetap ringan.

Setelah menarik perubahan yang membawa migrasi baru (`migrations/`), jalankan `npm run db:migrate` untuk database lokal, dan `npx wrangler d1 migrations apply DB --remote` untuk database online.
